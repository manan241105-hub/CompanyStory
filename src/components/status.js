export function issueTitle(title) {
  return ({
    'Currency units standardised':'All amounts converted to rupees',
    'Equivalent duplicate excluded':'Duplicate filing removed from calculations',
    'Revised accounts selected':'Original replaced by revised filing'
  })[title] || title;
}

export function displayStatus(record) {
  if (record.status === 'Superseded') return 'Replaced by revised filing';
  if (record.status === 'Included' && record.raw.form === 'Accounts' && !record.warnings.some(w => w.status === 'Needs Verification')) return 'Original';
  return record.status === 'Included' && record.warnings.some(w => w.status === 'Needs Verification')
    ? 'Needs Verification' : record.status;
}
