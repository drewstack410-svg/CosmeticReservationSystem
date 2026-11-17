const userModel = require('../models/user');

/**
 * After PayMongo succeeds for checkoutType=vip_membership, mark the user VIP.
 */
async function fulfillVipMembershipPayment({ paymentIntentId, intent }) {
  const metadata = intent?.metadata || {};
  if (String(metadata.checkoutType || '') !== 'vip_membership') {
    return { skipped: true, reason: 'not_vip_membership' };
  }

  const userId = String(metadata.userId || '').trim();
  if (!userId) {
    const error = new Error('VIP payment is missing the member account');
    error.statusCode = 400;
    throw error;
  }

  const user = await userModel.findById(userId);
  if (!user) {
    const error = new Error('Member account not found');
    error.statusCode = 404;
    throw error;
  }

  if (user.isVip === true) {
    return { alreadyVip: true, userId, isVip: true };
  }

  await userModel.update(userId, { isVip: true });

  return {
    fulfilled: true,
    userId,
    isVip: true,
    amountPaid: Number(intent.amount || 0) / 100,
    paymentIntentId,
  };
}

module.exports = {
  fulfillVipMembershipPayment,
};
