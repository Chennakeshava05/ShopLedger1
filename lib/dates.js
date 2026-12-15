// Date utilities for ShopLedger (Indian DD/MM/YYYY format)

function pad2(n) {
  return ('0' + n).slice(-2);
}

function parseDateParts(str) {
  if (!str) return null;
  var s = String(str).trim();
  if (!s) return null;

  var year;
  var month;
  var day;
  var isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/.exec(s);
  var dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);

  if (isoMatch) {
    year = parseInt(isoMatch[1], 10);
    month = parseInt(isoMatch[2], 10);
    day = parseInt(isoMatch[3], 10);
  } else if (dmyMatch) {
    day = parseInt(dmyMatch[1], 10);
    month = parseInt(dmyMatch[2], 10);
    year = parseInt(dmyMatch[3], 10);
  } else {
    return null;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  var dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }

  return { year: year, month: month, day: day };
}

exports.today = function () {
  var d = new Date();
  return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
};

// Accepts DD/MM/YYYY or YYYY-MM-DD (or ISO timestamp) and returns DD/MM/YYYY
exports.normalizeDateKey = function (str) {
  var parts = parseDateParts(str);
  if (!parts) return str ? String(str).trim() : '';
  return pad2(parts.day) + '/' + pad2(parts.month) + '/' + parts.year;
};

// Returns chronological YYYY-MM-DD key for timezone-safe comparison & sorting
exports.toSortKey = function (str) {
  var parts = parseDateParts(str);
  if (!parts) return '';
  return parts.year + '-' + pad2(parts.month) + '-' + pad2(parts.day);
};

exports.getFiscalYear = function (dateStr) {
  var parts = parseDateParts(dateStr) || parseDateParts(exports.today());
  var month = parts.month;
  var year = parts.year;
  if (month >= 4) {
    return 'FY' + String(year).slice(-2) + '-' + String(year + 1).slice(-2);
  }
  return 'FY' + String(year - 1).slice(-2) + '-' + String(year).slice(-2);
};
