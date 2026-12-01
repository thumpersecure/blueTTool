const GattDecoder = require('../../js/gatt-decoder.js');

describe('GattDecoder', () => {
  it('normalizes 16-bit and canonical 128-bit Bluetooth SIG UUIDs', () => {
    expect(GattDecoder.normalizeShortUuid('2a19')).toBe('2a19');
    expect(GattDecoder.normalizeShortUuid('00002A19-0000-1000-8000-00805F9B34FB')).toBe('2a19');
    expect(GattDecoder.normalizeShortUuid('custom-uuid')).toBe('custom-uuid');
    expect(GattDecoder.normalizeShortUuid('')).toBe('');
  });

  it('decodes Battery Level (0x2a19)', () => {
    const res = GattDecoder.decodeCharacteristic('00002a19-0000-1000-8000-00805f9b34fb', '5c');
    expect(res).toEqual({ label: 'Battery', formatted: '92%', percent: 92 });

    const clamped = GattDecoder.decodeCharacteristic('2a19', 'ff');
    expect(clamped.percent).toBe(100);
  });

  it('decodes Heart Rate Measurement (0x2a37) in 8-bit and 16-bit formats', () => {
    const hr8 = GattDecoder.decodeCharacteristic('2a37', '00:48');
    expect(hr8).toEqual({ label: 'Heart Rate', formatted: '72 bpm', value: 72 });

    const hr16 = GattDecoder.decodeCharacteristic('2a37', '01:08:01');
    expect(hr16).toEqual({ label: 'Heart Rate', formatted: '264 bpm', value: 264 });
  });

  it('decodes Body Sensor Location, Alert Level, and Tx Power Level', () => {
    expect(GattDecoder.decodeCharacteristic('2a38', '02').formatted).toBe('Wrist');
    expect(GattDecoder.decodeCharacteristic('2a38', '09').formatted).toBe('Location #9');

    expect(GattDecoder.decodeCharacteristic('2a06', '02').formatted).toBe('High Alert (2)');
    expect(GattDecoder.decodeCharacteristic('2a06', '05').formatted).toBe('Custom (5)');

    expect(GattDecoder.decodeCharacteristic('2a07', 'fc')).toEqual({
      label: 'Tx Power',
      formatted: '-4 dBm',
      value: -4,
    });
  });

  it('decodes Appearance (0x2a01), Temperature (0x2a6e), Humidity (0x2a6f), and Current Time (0x2a2b)', () => {
    expect(GattDecoder.decodeCharacteristic('2a01', 'c1:00').formatted).toBe('Sports Watch');
    expect(GattDecoder.decodeCharacteristic('2a01', 'c5:00').formatted).toBe('Generic Watch');
    expect(GattDecoder.decodeCharacteristic('2a01', 'ff:7f').formatted).toBe('Code 0x7fff');

    const temp = GattDecoder.decodeCharacteristic('2a6e', '9a:08'); // 2202 -> 22.02 °C
    expect(temp.label).toBe('Temperature');
    expect(temp.formatted).toContain('22.02 °C');

    const negTemp = GattDecoder.decodeCharacteristic('2a6e', '9c:ff'); // -100 -> -1.00 °C
    expect(negTemp.value).toBe(-1);

    const hum = GattDecoder.decodeCharacteristic('2a6f', '88:13'); // 5000 -> 50.00%
    expect(hum).toEqual({ label: 'Humidity', formatted: '50.00%', value: 50 });

    const time = GattDecoder.decodeCharacteristic('2a2b', 'ea:07:0c:01:0f:1e:05');
    expect(time).toEqual({ label: 'Current Time', formatted: '2026-12-01 15:30:05' });
  });

  it('falls back to generic numeric decoding for non-ASCII binary payloads and skips ASCII text', () => {
    expect(GattDecoder.decodeCharacteristic('2a00', '48:69', 'Hi')).toBeNull();
    expect(GattDecoder.decodeCharacteristic('ffff', 'fe', '')).toEqual({
      label: 'Decoded',
      formatted: 'uint8: 254 / int8: -2',
    });
    expect(GattDecoder.decodeCharacteristic('ffff', '05', '')).toEqual({
      label: 'Decoded',
      formatted: 'uint8: 5',
    });
    expect(GattDecoder.decodeCharacteristic('ffff', '01:02', '')).toEqual({
      label: 'Decoded',
      formatted: 'uint16 LE: 513',
    });
    expect(GattDecoder.decodeCharacteristic('ffff', '01:00:00:00', '')).toEqual({
      label: 'Decoded',
      formatted: 'uint32 LE: 1',
    });
    expect(GattDecoder.decodeCharacteristic('ffff', '01:02:03', '')).toBeNull();
    expect(GattDecoder.decodeCharacteristic('ffff', '', '')).toBeNull();
  });

  it('encodes UTF-8 text to colon-separated hex and enforces size bounds', () => {
    expect(GattDecoder.textToHex('Hi')).toBe('48:69');
    expect(() => GattDecoder.textToHex('')).toThrow(/Text payload required/i);
    expect(() => GattDecoder.textToHex('a'.repeat(513))).toThrow(/too large/i);
  });

  it('returns empty array on malformed hex input', () => {
    expect(GattDecoder.hexToBytes('zz')).toEqual([]);
    expect(GattDecoder.hexToBytes('123')).toEqual([]);
    expect(GattDecoder.hexToBytes('0a:ff')).toEqual([10, 255]);
  });
});
