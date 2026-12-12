// Balance maths, in integer cents. Positive net = that person is owed money.
function netByUser(members, expenses, settlements) {
  // start everyone at zero
  const net = new Map(members.map((member) => [member.userId, 0]));

  // add cents to a member
  function addToNet(userId, cents) {
    if (!net.has(userId)) return; // someone left the house: ignore their old rows
    net.set(userId, net.get(userId) + cents);
  }

  // Whoever paid gets the money back; everybody pays their own share.
  for (const expense of expenses) {
    addToNet(expense.paidBy, expense.amountCents);
    for (const share of expense.shares) addToNet(share.userId, -share.amountCents);
  }

  // A settlement already moved real money, so it cancels part of the debt.
  for (const settlement of settlements) {
    addToNet(settlement.fromUserId, settlement.amountCents);
    addToNet(settlement.toUserId, -settlement.amountCents);
  }

  // return net per user
  return net;
}

// Greedy: the biggest debtor pays the biggest creditor until everybody is at zero.
// This gives at most (people - 1) transfers, which is all a house needs.
function whoOwesWhom(net) {
  // list of debtors
  const debtors = [...net.entries()]
    .filter(([, cents]) => cents < 0)
    .map(([userId, cents]) => ({ userId, cents: -cents }))
    .sort((a, b) => b.cents - a.cents);
  // list of creditors
  const creditors = [...net.entries()]
    .filter(([, cents]) => cents > 0)
    .map(([userId, cents]) => ({ userId, cents }))
    .sort((a, b) => b.cents - a.cents);

  // transfer list and pointers
  const transfers = [];
  let debtor = 0;
  let creditor = 0;

  // match debtors with creditors
  while (debtor < debtors.length && creditor < creditors.length) {
    const amountCents = Math.min(debtors[debtor].cents, creditors[creditor].cents);
    transfers.push({
      fromUserId: debtors[debtor].userId,
      toUserId: creditors[creditor].userId,
      amountCents,
    });
    // reduce both remaining amounts
    debtors[debtor].cents -= amountCents;
    creditors[creditor].cents -= amountCents;
    // move to next person
    if (debtors[debtor].cents === 0) debtor += 1;
    if (creditors[creditor].cents === 0) creditor += 1;
  }

  return transfers;
}

// The API shape: per-member net plus the short list of "who pays whom".
function calculateBalances(members, expenses, settlements) {
  const net = netByUser(members, expenses, settlements);

  // build balances response
  return {
    members: members.map((member) => ({
      userId: member.userId,
      displayName: member.displayName,
      netCents: net.get(member.userId),
    })),
    // list of transfers
    transfers: whoOwesWhom(net),
  };
}

// export balance functions
module.exports = { calculateBalances, netByUser, whoOwesWhom };