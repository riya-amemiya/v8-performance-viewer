export function totalsByCustomer(orders) {
  const totals = new Map();
  for (const { customer, lines } of orders) {
    let total = totals.get(customer) ?? 0;
    for (const [quantity, price] of lines) total += quantity * price;
    totals.set(customer, total);
  }
  return totals;
}

export function best(totals) {
  let winner = -1;
  let highest = -Infinity;
  for (const [customer, total] of totals) {
    if (total > highest) {
      highest = total;
      winner = customer;
    }
  }
  return [winner, highest];
}
