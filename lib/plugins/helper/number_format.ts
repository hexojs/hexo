interface Options {
  delimiter?: string;
  separator?: string;
  precision?: number | false;
}

function numberFormatHelper(num: number, options: Options = {}) {
  const split = num.toString().split('.');
  let before = split.shift();
  let after = split.length ? split[0] : '';
  const delimiter = options.delimiter || ',';
  const separator = options.separator || '.';
  const { precision } = options;
  let sign = '';

  // Keep the minus sign out of the digit grouping below
  if (before.startsWith('-')) {
    sign = '-';
    before = before.slice(1);
  }

  if (precision) {
    const afterLength = after.length;

    if (afterLength > precision) {
      const roundUp = Number(after[precision]) >= 5;
      after = after.substring(0, precision);

      if (roundUp) {
        // Add one to the last kept digit and carry it over any 9s,
        // into the integer part if needed (e.g. 9.96 -> 10.0)
        const digits = (before + after).split('');
        let i = digits.length - 1;

        while (i >= 0 && digits[i] === '9') {
          digits[i] = '0';
          i--;
        }

        if (i < 0) {
          digits.unshift('1');
        } else {
          digits[i] = String(Number(digits[i]) + 1);
        }

        before = digits.slice(0, digits.length - precision).join('');
        after = digits.slice(digits.length - precision).join('');
      }
    } else {
      for (let i = 0, len = precision - afterLength; i < len; i++) {
        after += '0';
      }
    }
  } else if (precision === 0) {
    after = '';
  }

  if (delimiter) {
    const beforeArr: string[] = [];
    const beforeLength = before.length;
    const beforeFirst = beforeLength % 3;

    if (beforeFirst) beforeArr.push(before.slice(0, beforeFirst));

    for (let i = beforeFirst; i < beforeLength; i += 3) {
      beforeArr.push(before.slice(i, i + 3));
    }

    before = beforeArr.join(delimiter);
  }

  return sign + before + (after ? separator + after : '');
}

export = numberFormatHelper;
