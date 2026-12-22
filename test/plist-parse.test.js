#!/usr/bin/env node

const assert = require('assert');
const plist = require('plist');

const SAMPLE_XML =
  '<?xml version="1.0" encoding="UTF-8"?>' +
  '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">' +
  '<plist version="1.0"><dict>' +
  '<key>PayloadDisplayName</key><string>Wi-Fi</string>' +
  '<key>PayloadUUID</key><string>00000000-0000-0000-0000-000000000001</string>' +
  '<key>cert</key><data>SGVsbG8=</data>' +
  '<key>enabled</key><true/>' +
  '<key>count</key><integer>7</integer>' +
  '</dict></plist>';

function certFieldToBase64(value) {
  if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
    return Buffer.from(value).toString('base64');
  }
  throw new Error('expected binary-like cert data');
}

function run() {
  const fromXml = plist.parse(SAMPLE_XML);
  assert.strictEqual(fromXml.PayloadDisplayName, 'Wi-Fi');
  assert.strictEqual(fromXml.count, 7);
  assert.strictEqual(fromXml.enabled, true);
  assert.strictEqual(certFieldToBase64(fromXml.cert), 'SGVsbG8=');

  const nested = {
    PayloadContent: [{ PayloadType: 'com.apple.wifi.managed', SSID: 'Example' }],
    meta: { version: 2 },
  };
  const roundTrip = plist.parse(plist.build(nested));
  assert.deepStrictEqual(roundTrip, nested);

  const binaryInput = { foo: 'bar', nested: { n: 42, flag: false } };
  const binaryBuf = plist.buildBinary(binaryInput);
  assert.ok(binaryBuf instanceof Uint8Array || Buffer.isBuffer(binaryBuf));
  const magic = Buffer.from(binaryBuf).slice(0, 8).toString('ascii');
  assert.strictEqual(magic, 'bplist00');
  const fromBinary = plist.parse(binaryBuf);
  assert.deepStrictEqual(fromBinary, binaryInput);

  const withData = plist.buildBinary({ blob: new Uint8Array([1, 2, 3]) });
  const parsedBlob = plist.parse(withData);
  assert.ok(parsedBlob.blob instanceof Uint8Array);
  assert.deepStrictEqual(Array.from(parsedBlob.blob), [1, 2, 3]);

  assert.throws(
    () => plist.parse(Buffer.from('bplist00')),
    (err) => err instanceof Error && /Invalid binary plist/i.test(err.message),
    'truncated binary plist should fail fast with a clear error'
  );

  assert.throws(
    () => plist.parse('not a plist at all'),
    (err) => err instanceof Error,
    'non-plist text should throw'
  );

  console.log('plist-parse.test.js: all assertions passed');
}

run();