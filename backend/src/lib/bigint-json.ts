(BigInt.prototype as unknown as { toJSON: () => number }).toJSON = function () {
  return Number(this);
};
