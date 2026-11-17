import 'dart:async';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

import '../api/chats_api.dart';
import '../config/api_client.dart';
import '../theme/app_palette.dart';

class ChatPage extends StatefulWidget {
  const ChatPage({
    super.key,
    required this.userUid,
  });

  final String userUid;

  static Future<void> open(BuildContext context, {required String userUid}) {
    return Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ChatPage(userUid: userUid),
      ),
    );
  }

  @override
  State<ChatPage> createState() => _ChatPageState();
}

class _ChatPageState extends State<ChatPage> {
  final TextEditingController _controller = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  final List<Map<String, dynamic>> _optimistic = [];
  StreamSubscription<QuerySnapshot<Map<String, dynamic>>>? _liveSub;
  Timer? _pollTimer;
  bool _sending = false;
  bool _loading = true;
  List<Map<String, dynamic>> _messages = [];
  String? _error;
  int _seenCount = -1;

  @override
  void initState() {
    super.initState();
    _startRealtime();
  }

  @override
  void dispose() {
    _liveSub?.cancel();
    _pollTimer?.cancel();
    _controller.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _startRealtime() async {
    try {
      await fetchMyChatThread();
      await markChatThreadRead(widget.userUid);
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } catch (error) {
      debugPrint('Failed to open chat: $error');
    }

    _listenLive();
    await _loadMessagesViaApi(silent: false);
    _pollTimer?.cancel();
    _pollTimer = Timer.periodic(
      const Duration(seconds: 1),
      (_) => _loadMessagesViaApi(silent: true),
    );
  }

  void _listenLive() {
    _liveSub?.cancel();
    _liveSub = FirebaseFirestore.instance
        .collection('chatThreads')
        .doc(widget.userUid)
        .collection('messages')
        .snapshots(includeMetadataChanges: true)
        .listen(
      (snapshot) {
        if (!mounted) return;
        _mergeMessages(_fromDocs(snapshot.docs));
      },
      onError: (error) {
        debugPrint('Chat live listener failed, using API polling: $error');
      },
    );
  }

  List<Map<String, dynamic>> _fromDocs(
    List<QueryDocumentSnapshot<Map<String, dynamic>>> docs,
  ) {
    return docs.map((doc) {
      final data = doc.data();
      return {
        'id': doc.id,
        ...data,
        'createdAtMs': _messageTimeMs({'id': doc.id, ...data}),
      };
    }).toList();
  }

  int _messageTimeMs(Map<String, dynamic> message) {
    final ms = message['createdAtMs'];
    if (ms is num && ms > 0) return ms.toInt();

    final createdAt = message['createdAt'];
    if (createdAt is Timestamp) return createdAt.millisecondsSinceEpoch;
    if (createdAt is DateTime) return createdAt.millisecondsSinceEpoch;
    if (createdAt is String) {
      return DateTime.tryParse(createdAt)?.millisecondsSinceEpoch ?? 0;
    }
    return 0;
  }

  void _mergeMessages(List<Map<String, dynamic>> incoming) {
    final map = <String, Map<String, dynamic>>{
      for (final message in _messages)
        if (message['id'] != null) message['id'].toString(): message,
    };
    for (final message in incoming) {
      final id = message['id']?.toString();
      if (id == null || id.isEmpty) continue;
      map[id] = message;
    }

    final merged = map.values.toList()
      ..sort((a, b) => _messageTimeMs(a).compareTo(_messageTimeMs(b)));

    if (!mounted) return;
    setState(() {
      _messages = merged;
      _loading = false;
      _error = null;
      _optimistic.removeWhere((pending) => merged.any((message) {
        return message['id'] == pending['id']
            || (
              message['senderId'] == pending['senderId']
              && message['text'] == pending['text']
              && (_messageTimeMs(message) - _messageTimeMs(pending)).abs() < 20000
            );
      }));
    });
  }

  Future<void> _loadMessagesViaApi({required bool silent}) async {
    try {
      final messages = await fetchChatMessages(widget.userUid);
      if (!mounted) return;
      _mergeMessages(messages);
      if (!silent) {
        await markChatThreadRead(widget.userUid);
      }
    } on ApiException catch (error) {
      if (!mounted || silent) return;
      setState(() {
        _error = error.message;
        _loading = false;
      });
    }
  }

  List<Map<String, dynamic>> get _visibleMessages {
    final confirmed = _messages;
    final pending = _optimistic.where((pending) {
      return !confirmed.any((message) {
        return message['id'] == pending['id']
            || (
              message['senderId'] == pending['senderId']
              && message['text'] == pending['text']
              && (_messageTimeMs(message) - _messageTimeMs(pending)).abs() < 20000
            );
      });
    });
    return [...confirmed, ...pending]
      ..sort((a, b) => _messageTimeMs(a).compareTo(_messageTimeMs(b)));
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scrollController.hasClients) return;
      _scrollController.animateTo(
        _scrollController.position.maxScrollExtent,
        duration: const Duration(milliseconds: 180),
        curve: Curves.easeOut,
      );
    });
  }

  Future<void> _send() async {
    final text = _controller.text.trim();
    if (text.isEmpty || _sending) return;

    final createdAtMs = DateTime.now().millisecondsSinceEpoch;
    final optimistic = {
      'id': 'local-$createdAtMs',
      'senderId': widget.userUid,
      'senderRole': 'customer',
      'senderName': 'You',
      'text': text,
      'createdAt': DateTime.fromMillisecondsSinceEpoch(createdAtMs).toIso8601String(),
      'createdAtMs': createdAtMs,
      'pending': true,
    };

    setState(() {
      _sending = true;
      _optimistic.add(optimistic);
    });
    _controller.clear();
    _scrollToBottom();

    try {
      await sendChatMessage(widget.userUid, text);
      await _loadMessagesViaApi(silent: true);
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _optimistic.removeWhere((item) => item['id'] == optimistic['id']);
        _controller.text = text;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(error.message),
          backgroundColor: livePalette.error,
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _sending = false);
      }
    }
  }

  DateTime? _asLocalDate(dynamic value) {
    DateTime? date;
    if (value is Timestamp) {
      date = value.toDate();
    } else if (value is DateTime) {
      date = value;
    } else if (value is String) {
      date = DateTime.tryParse(value);
    } else if (value is num) {
      date = DateTime.fromMillisecondsSinceEpoch(value.toInt());
    }
    return date?.toLocal();
  }

  String _clockLabel(DateTime date) {
    final hour = date.hour % 12 == 0 ? 12 : date.hour % 12;
    final minute = date.minute.toString().padLeft(2, '0');
    final period = date.hour >= 12 ? 'PM' : 'AM';
    return '$hour:$minute $period';
  }

  /// Same layout as the clinic dashboard: time only for today, otherwise "Oct 20, 11:52 PM".
  String _formatTime(dynamic value) {
    final date = _asLocalDate(value);
    if (date == null) return '';

    final now = DateTime.now();
    final sameDay = date.year == now.year
        && date.month == now.month
        && date.day == now.day;
    final time = _clockLabel(date);
    if (sameDay) return time;

    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${months[date.month - 1]} ${date.day}, $time';
  }

  Widget _messageBubble(Map<String, dynamic> message) {
    final mine = message['senderRole']?.toString() == 'customer'
        || message['senderId']?.toString() == widget.userUid;
    final name = message['senderName']?.toString() ?? (mine ? 'You' : 'Clinic');
    final text = message['text']?.toString() ?? '';
    final pending = message['pending'] == true;

    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: MediaQuery.of(context).size.width * 0.78,
        ),
        child: Opacity(
          opacity: pending ? 0.72 : 1,
          child: Container(
            margin: const EdgeInsets.symmetric(vertical: 4),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: mine ? livePalette.primary : livePalette.backgroundAlt,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  mine ? 'You' : (name.isEmpty ? 'Clinic' : name),
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: mine
                        ? livePalette.primaryContrast.withValues(alpha: 0.85)
                        : livePalette.textMuted,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  text,
                  style: TextStyle(
                    fontSize: 14,
                    height: 1.4,
                    color: mine ? livePalette.primaryContrast : livePalette.text,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  _formatTime(message['createdAt'] ?? message['createdAtMs']),
                  style: TextStyle(
                    fontSize: 10,
                    color: mine
                        ? livePalette.primaryContrast.withValues(alpha: 0.75)
                        : livePalette.textMuted,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _composer() {
    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
        child: Row(
          children: [
            Expanded(
              child: TextField(
                controller: _controller,
                minLines: 1,
                maxLines: 4,
                textInputAction: TextInputAction.send,
                onSubmitted: (_) => _send(),
                decoration: InputDecoration(
                  hintText: 'Message the clinic',
                  filled: true,
                  fillColor: livePalette.backgroundAlt,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(20),
                    borderSide: BorderSide(color: livePalette.border),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(20),
                    borderSide: BorderSide(color: livePalette.border),
                  ),
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 10,
                  ),
                ),
              ),
            ),
            const SizedBox(width: 4),
            IconButton(
              onPressed: _sending ? null : _send,
              icon: _sending
                  ? SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: livePalette.primary,
                      ),
                    )
                  : Icon(Icons.send, color: livePalette.primary),
            ),
          ],
        ),
      ),
    );
  }

  Widget _messageList(List<Map<String, dynamic>> messages) {
    if (messages.length != _seenCount) {
      _seenCount = messages.length;
      if (messages.isNotEmpty) {
        markChatThreadRead(widget.userUid).catchError((_) {});
      }
      _scrollToBottom();
    }

    if (_loading && messages.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    if (messages.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            'Message the clinic and a staff member will reply here.',
            textAlign: TextAlign.center,
            style: TextStyle(color: livePalette.textMuted),
          ),
        ),
      );
    }

    return ListView.builder(
      controller: _scrollController,
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
      itemCount: messages.length,
      itemBuilder: (context, index) => _messageBubble(messages[index]),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: livePalette.paper,
      appBar: AppBar(
        title: const Text('Messages'),
      ),
      body: Column(
        children: [
          if (_error != null)
            Material(
              color: livePalette.error.withValues(alpha: 0.08),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Text(
                  _error!,
                  style: TextStyle(color: livePalette.error, fontSize: 13),
                ),
              ),
            ),
          Expanded(child: _messageList(_visibleMessages)),
          Divider(height: 1, color: livePalette.border),
          _composer(),
        ],
      ),
    );
  }
}
