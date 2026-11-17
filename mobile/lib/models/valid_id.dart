class ValidId {
  final String name;
  final String? imageUrl;

  const ValidId({
    required this.name,
    this.imageUrl,
  });

  factory ValidId.fromMap(Map<String, dynamic> data) {
    return ValidId(
      name: data['name'] ?? '',
      imageUrl: data['imageUrl'] as String? ?? data['faceJpgUrl'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'name': name,
      'imageUrl': imageUrl,
    };
  }
}
