import { RIDER_NAME_MAX, validateRiderName } from './validate-rider-name';

describe('validateRiderName', () => {
  it.each(['Quinn', '  Quinn  ', 'Zoë Ångström', '<b>Ana</b>', 'a', 'x'.repeat(30)])(
    'accepts %j',
    (name) => {
      expect(validateRiderName(name, ['Maya'])).toBeNull();
    },
  );

  it.each(['', '   ', '\t\n'])('refuses %j as empty', (name) => {
    expect(validateRiderName(name, [])).toEqual({ code: 'empty', length: 0, existing: null });
  });

  it('refuses a name over 30 characters, and says how long it is', () => {
    expect(RIDER_NAME_MAX).toBe(30);
    expect(validateRiderName('x'.repeat(31), [])).toEqual({
      code: 'too-long',
      length: 31,
      existing: null,
    });
    expect(validateRiderName('Maximiliana Featherstonehaugh-Smythe', [])?.length).toBe(36);
  });

  it('measures the name after trimming it, in characters as a person counts them', () => {
    expect(validateRiderName('  ' + 'x'.repeat(30) + '  ', [])).toBeNull();
    expect(validateRiderName('🚴'.repeat(30), [])).toBeNull();
    expect(validateRiderName('🚴'.repeat(31), [])?.code).toBe('too-long');
  });

  it.each([' quinn ', 'QUINN', 'Q u i n n', 'quinn'])(
    'refuses %j as the same as Quinn, apart from capitals and spaces',
    (name) => {
      expect(validateRiderName(name, ['Maya', 'Quinn'])).toEqual({
        code: 'duplicate',
        length: [...name.trim()].length,
        existing: 'Quinn',
      });
    },
  );

  it('does not take a different name for a duplicate', () => {
    expect(validateRiderName('Quinn B', ['Quinn'])).toBeNull();
    expect(validateRiderName('Quin', ['Quinn'])).toBeNull();
  });
});
