/**
 * BlueTTool - Smart GATT Data Decoder & Payload Encoder
 * Decodes standard Bluetooth SIG characteristic values into human-readable form
 * and converts UTF-8 text to colon-separated hex payloads for GATT writes.
 */
const GattDecoder = (() => {
  const MAX_PAYLOAD_BYTES = 512;

  const ALERT_LEVELS = {
    0: 'No Alert',
    1: 'Mild Alert',
    2: 'High Alert',
  };

  const APPEARANCE_CATEGORIES = {
    0: 'Unknown',
    64: 'Generic Phone',
    128: 'Generic Computer',
    192: 'Generic Watch',
    193: 'Sports Watch',
    256: 'Generic Clock',
    320: 'Generic Display',
    384: 'Generic Remote Control',
    512: 'Generic Tag',
    576: 'Generic Keyring',
    768: 'Generic Thermometer',
    832: 'Generic Heart Rate Sensor',
    833: 'Heart Rate Belt',
    896: 'Generic Blood Pressure',
    960: 'Human Interface Device (HID)',
    961: 'Keyboard',
    962: 'Mouse',
    963: 'Joystick',
    964: 'Gamepad',
    1024: 'Generic Glucose Meter',
    1088: 'Running Walking Sensor',
    1152: 'Cycling Sensor',
    1216: 'Control Device',
    1280: 'Network Device',
    1344: 'Generic Sensor',
    1408: 'Light Fixture',
    1984: 'Generic Audio Sink',
    2112: 'Speaker',
    2113: 'Headphones',
    2114: 'Earbuds',
  };

  const BODY_SENSOR_LOCATIONS = {
    0: 'Other',
    1: 'Chest',
    2: 'Wrist',
    3: 'Finger',
    4: 'Hand',
    5: 'Ear Lobe',
    6: 'Foot',
  };

  function normalizeShortUuid(uuid) {
    const raw = String(uuid || '')
      .toLowerCase()
      .trim();
    if (!raw) return '';
    if (/^[0-9a-f]{4}$/.test(raw)) return raw;
    const match = raw.match(/^0000([0-9a-f]{4})-0000-1000-8000-00805f9b34fb$/);
    return match ? match[1] : raw;
  }

  function hexToBytes(hex) {
    const clean = String(hex || '').replace(/[:\s]/g, '');
    if (!clean || clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) {
      return [];
    }
    const bytes = [];
    for (let i = 0; i < clean.length; i += 2) {
      bytes.push(parseInt(clean.substring(i, i + 2), 16));
    }
    return bytes;
  }

  function textToHex(text) {
    const str = String(text ?? '');
    if (!str) {
      throw new Error('Text payload required');
    }
    let bytes;
    if (typeof TextEncoder !== 'undefined') {
      bytes = Array.from(new TextEncoder().encode(str));
    } else {
      bytes = Array.from(str, (ch) => ch.charCodeAt(0) & 0xff);
    }
    if (bytes.length > MAX_PAYLOAD_BYTES) {
      throw new Error(`Text payload too large (max ${MAX_PAYLOAD_BYTES} bytes)`);
    }
    return bytes.map((b) => b.toString(16).padStart(2, '0')).join(':');
  }

  function readUint16LE(bytes, offset = 0) {
    return bytes[offset] | (bytes[offset + 1] << 8);
  }

  function readInt16LE(bytes, offset = 0) {
    const u = readUint16LE(bytes, offset);
    return u >= 0x8000 ? u - 0x10000 : u;
  }

  function readInt8(byte) {
    return byte >= 0x80 ? byte - 0x100 : byte;
  }

  function readUint32LE(bytes, offset = 0) {
    return (
      (bytes[offset] |
        (bytes[offset + 1] << 8) |
        (bytes[offset + 2] << 16) |
        (bytes[offset + 3] << 24)) >>>
      0
    );
  }

  function isPrintableAscii(str) {
    return typeof str === 'string' && str.length > 0 && /^[\x20-\x7E]+$/.test(str);
  }

  /**
   * Decode a GATT characteristic value into a structured human-readable object.
   * Returns null if there is no meaningful decode beyond raw hex/text.
   */
  function decodeCharacteristic(uuid, hexValue, textValue) {
    const bytes = hexToBytes(hexValue);
    if (bytes.length === 0) return null;
    const shortUuid = normalizeShortUuid(uuid);

    // 0x2a19: Battery Level (uint8 %)
    if (shortUuid === '2a19') {
      const pct = Math.min(100, Math.max(0, bytes[0]));
      return {
        label: 'Battery',
        formatted: `${pct}%`,
        percent: pct,
      };
    }

    // 0x2a37: Heart Rate Measurement
    if (shortUuid === '2a37' && bytes.length >= 2) {
      const flags = bytes[0];
      const is16Bit = (flags & 0x01) !== 0;
      const bpm = is16Bit && bytes.length >= 3 ? readUint16LE(bytes, 1) : bytes[1];
      return {
        label: 'Heart Rate',
        formatted: `${bpm} bpm`,
        value: bpm,
      };
    }

    // 0x2a38: Body Sensor Location
    if (shortUuid === '2a38') {
      const loc = BODY_SENSOR_LOCATIONS[bytes[0]] || `Location #${bytes[0]}`;
      return {
        label: 'Sensor Location',
        formatted: loc,
      };
    }

    // 0x2a06: Alert Level
    if (shortUuid === '2a06') {
      const name = ALERT_LEVELS[bytes[0]];
      return {
        label: 'Alert Level',
        formatted: name ? `${name} (${bytes[0]})` : `Custom (${bytes[0]})`,
      };
    }

    // 0x2a07: Tx Power Level (sint8 dBm)
    if (shortUuid === '2a07') {
      const dbm = readInt8(bytes[0]);
      return {
        label: 'Tx Power',
        formatted: `${dbm} dBm`,
        value: dbm,
      };
    }

    // 0x2a01: Appearance (uint16 LE)
    if (shortUuid === '2a01' && bytes.length >= 2) {
      const code = readUint16LE(bytes, 0);
      const exact = APPEARANCE_CATEGORIES[code];
      const category = APPEARANCE_CATEGORIES[code & 0xffc0];
      const label = exact || category || `Code 0x${code.toString(16).padStart(4, '0')}`;
      return {
        label: 'Appearance',
        formatted: label,
      };
    }

    // 0x2a6e: Temperature (sint16 LE, 0.01 °C)
    if (shortUuid === '2a6e' && bytes.length >= 2) {
      const celsius = readInt16LE(bytes, 0) / 100;
      const fahrenheit = (celsius * 9) / 5 + 32;
      return {
        label: 'Temperature',
        formatted: `${celsius.toFixed(2)} °C (${fahrenheit.toFixed(1)} °F)`,
        value: celsius,
      };
    }

    // 0x2a6f: Humidity (uint16 LE, 0.01 %)
    if (shortUuid === '2a6f' && bytes.length >= 2) {
      const pct = readUint16LE(bytes, 0) / 100;
      return {
        label: 'Humidity',
        formatted: `${pct.toFixed(2)}%`,
        value: pct,
      };
    }

    // 0x2a2b: Current Time (YYYY MM DD HH mm ss)
    if (shortUuid === '2a2b' && bytes.length >= 7) {
      const year = readUint16LE(bytes, 0);
      const month = String(bytes[2]).padStart(2, '0');
      const day = String(bytes[3]).padStart(2, '0');
      const hour = String(bytes[4]).padStart(2, '0');
      const min = String(bytes[5]).padStart(2, '0');
      const sec = String(bytes[6]).padStart(2, '0');
      return {
        label: 'Current Time',
        formatted: `${year}-${month}-${day} ${hour}:${min}:${sec}`,
      };
    }

    // Skip generic numeric decode if value is already clean ASCII text (e.g. Device Name)
    if (isPrintableAscii(textValue) && bytes.length >= 2) {
      return null;
    }

    // Generic short binary numeric decode
    if (bytes.length === 1) {
      const signed = readInt8(bytes[0]);
      const extra = signed < 0 ? ` / int8: ${signed}` : '';
      return {
        label: 'Decoded',
        formatted: `uint8: ${bytes[0]}${extra}`,
      };
    }
    if (bytes.length === 2) {
      return {
        label: 'Decoded',
        formatted: `uint16 LE: ${readUint16LE(bytes, 0)}`,
      };
    }
    if (bytes.length === 4) {
      return {
        label: 'Decoded',
        formatted: `uint32 LE: ${readUint32LE(bytes, 0)}`,
      };
    }

    return null;
  }

  return {
    decodeCharacteristic,
    textToHex,
    hexToBytes,
    normalizeShortUuid,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GattDecoder;
}
