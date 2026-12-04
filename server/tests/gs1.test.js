import test from "node:test";import assert from "node:assert/strict";import {parseGs1} from "../utils/gs1.js";
test("parses parenthesized GTIN and expiry",()=>{const x=parseGs1("(01)09506000134352(17)271231(10)LOT-42");assert.equal(x.gtin,"09506000134352");assert.equal(x.expiryDate,"2027-12-31");assert.equal(x.lot,"LOT-42");});
test("parses GS1 separator-delimited lot and serial",()=>{const x=parseGs1("01095060001343521727123110BATCH7\u001d21SERIAL9");assert.equal(x.gtin,"09506000134352");assert.equal(x.expiryDate,"2027-12-31");assert.equal(x.lot,"BATCH7");assert.equal(x.serial,"SERIAL9");});

import {totp} from "../utils/totp.js";
test("TOTP matches RFC 6238 SHA-1 six-digit vector at 59 seconds",()=>{assert.equal(totp("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",59000),"287082");});
