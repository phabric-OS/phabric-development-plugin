#!/usr/bin/env node

// scripts/share-link-main.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

// src/features/schema-map/models/ShareState.ts
var SHARE_VERSION = 1;
var SHARE_FIELDS = [
  "v",
  "src",
  "db",
  "schema",
  "diagram",
  "sql",
  "bridge",
  "drop",
  "audit",
  "lineage",
  "rail",
  "pos",
  "sel"
];
var PACKED_PARAM = "erd";
function paramName(field) {
  return `erd${field.charAt(0).toUpperCase()}${field.slice(1)}`;
}
var SOURCE_WIRE = {
  SNOWFLAKE: "snowflake",
  DATAVERSE: "dataverse",
  PROTOTYPE: "prototype"
};
function toFields(state, options) {
  const fields = { v: String(SHARE_VERSION) };
  if (state.source) {
    fields.src = SOURCE_WIRE[state.source.type];
    if (state.source.database) fields.db = state.source.database;
    if (state.source.schema) fields.schema = state.source.schema;
  }
  if (state.diagramId) fields.diagram = state.diagramId;
  if (options.pointerOnly) return fields;
  if (state.prototype && state.source?.type === "PROTOTYPE") {
    if (state.prototype.sql) fields.sql = state.prototype.sql;
  }
  if (state.bridge && (state.source?.type === "PROTOTYPE" || state.source?.type === "SNOWFLAKE")) {
    if (state.bridge.tables.length > 0) fields.bridge = encodeList(state.bridge.tables);
    if (state.bridge.dismissed.length > 0) fields.drop = encodeList(state.bridge.dismissed);
  }
  if (options.view) {
    if (state.showAudit !== null) fields.audit = state.showAudit ? "1" : "0";
    if (state.showLineage !== null) fields.lineage = state.showLineage ? "1" : "0";
    if (state.rail) fields.rail = state.rail;
  }
  if (options.positions && state.positions) {
    const encoded = encodePositions(state.positions);
    if (encoded) fields.pos = encoded;
  }
  if (options.selection && state.selection) {
    fields.sel = encodeSelection(state.selection);
  }
  return fields;
}
function fromFields(fields) {
  const version = Number(fields.v);
  const source = readSource(fields);
  const diagramId = trimmed(fields.diagram);
  const prototype = readPrototype(fields, source);
  const state = {
    version: Number.isFinite(version) && version > 0 ? version : SHARE_VERSION,
    source,
    diagramId,
    prototype,
    bridge: readBridge(fields, source),
    showAudit: readBoolean(fields.audit),
    showLineage: readBoolean(fields.lineage),
    rail: readRail(fields.rail),
    positions: readPositions(fields.pos),
    selection: readSelection(fields.sel)
  };
  const actionable = state.source !== null || state.diagramId !== null || state.prototype !== null || state.bridge !== null || state.showAudit !== null || state.showLineage !== null || state.rail !== null || state.positions !== null || state.selection !== null;
  return actionable ? state : null;
}
function readSource(fields) {
  const raw = trimmed(fields.src)?.toLowerCase();
  const type = raw === "prototype" ? "PROTOTYPE" : raw === "dataverse" ? "DATAVERSE" : raw === "snowflake" || fields.db || fields.schema ? "SNOWFLAKE" : null;
  if (!type) return null;
  if (type === "PROTOTYPE") return { type, database: null, schema: null };
  if (type === "DATAVERSE") return { type, database: null, schema: trimmed(fields.schema) };
  return { type, database: trimmed(fields.db), schema: trimmed(fields.schema) };
}
function readPrototype(fields, source) {
  if (source?.type !== "PROTOTYPE") return null;
  const sql = fields.sql ?? "";
  return sql.trim() ? { sql } : null;
}
function readBridge(fields, source) {
  if (source?.type !== "PROTOTYPE" && source?.type !== "SNOWFLAKE") return null;
  const tables = decodeList(fields.bridge);
  const dismissed = decodeList(fields.drop);
  if (tables.length === 0 && dismissed.length === 0) return null;
  return { tables, dismissed };
}
function readBoolean(value) {
  if (value === void 0) return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "1" || normalized === "true" || normalized === "on") return true;
  if (normalized === "0" || normalized === "false" || normalized === "off") return false;
  return null;
}
function readRail(value) {
  const normalized = trimmed(value)?.toLowerCase();
  if (normalized === "details" || normalized === "prototype" || normalized === "bridge" || normalized === "closed") {
    return normalized;
  }
  if (normalized === "share") return "details";
  return null;
}
var DELIMITERS = /[,;%]/;
function encodeToken(token) {
  return DELIMITERS.test(token) ? encodeURIComponent(token) : token;
}
function decodeToken(token) {
  if (!token.includes("%")) return token;
  try {
    return decodeURIComponent(token);
  } catch {
    return token;
  }
}
function encodeList(values) {
  return values.map(encodeToken).join(",");
}
function decodeList(value) {
  if (!value) return [];
  return value.split(",").map((entry) => decodeToken(entry.trim())).filter((entry) => entry.length > 0);
}
function encodeSelection(selection) {
  const entity = encodeToken(selection.entityId);
  return selection.columnName ? `${entity}::${encodeToken(selection.columnName)}` : entity;
}
function readSelection(value) {
  const raw = trimmed(value);
  if (!raw) return null;
  const split = raw.indexOf("::");
  if (split < 0) return { entityId: decodeToken(raw) };
  const entityId = decodeToken(raw.slice(0, split));
  const columnName = decodeToken(raw.slice(split + 2));
  if (!entityId) return null;
  return columnName ? { entityId, columnName } : { entityId };
}
function encodePositions(positions) {
  return Object.entries(positions).map(([id, point]) => `${encodeToken(id)}:${Math.round(point.x)},${Math.round(point.y)}`).join(";");
}
function readPositions(value) {
  const raw = trimmed(value);
  if (!raw) return null;
  const positions = {};
  for (const entry of raw.split(";")) {
    const split = entry.lastIndexOf(":");
    if (split <= 0) continue;
    const id = decodeToken(entry.slice(0, split).trim());
    const [x, y] = entry.slice(split + 1).split(",").map((part) => Number(part.trim()));
    if (!id || !Number.isFinite(x) || !Number.isFinite(y)) continue;
    positions[id] = { x, y };
  }
  return Object.keys(positions).length > 0 ? positions : null;
}
function trimmed(value) {
  const result = value?.trim();
  return result ? result : null;
}

// src/features/schema-map/utils/shareCodec.ts
var READABLE_URL_MAX = 1200;
var URL_CAUTION_LENGTH = 2e3;
var URL_LIMIT_LENGTH = 8e3;
var MARKER_DEFLATE = "z";
var MARKER_PLAIN = "j";
function bytesToBase64Url(bytes) {
  let binary = "";
  const CHUNK = 32768;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function base64UrlToBytes(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, "="));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
function hasCompressionStream() {
  return typeof CompressionStream === "function" && typeof DecompressionStream === "function";
}
async function through(bytes, stream) {
  const writer = stream.writable.getWriter();
  void writer.write(bytes);
  void writer.close();
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}
async function packFields(fields) {
  const json = new TextEncoder().encode(JSON.stringify(fields));
  if (!hasCompressionStream()) return MARKER_PLAIN + bytesToBase64Url(json);
  try {
    const deflated = await through(json, new CompressionStream("deflate-raw"));
    return MARKER_DEFLATE + bytesToBase64Url(deflated);
  } catch {
    return MARKER_PLAIN + bytesToBase64Url(json);
  }
}
async function unpackFields(value) {
  const trimmed2 = value.trim();
  if (trimmed2.length < 2) return null;
  const marker = trimmed2[0];
  const body = trimmed2.slice(1);
  try {
    const bytes = base64UrlToBytes(body);
    let json;
    if (marker === MARKER_DEFLATE) {
      if (!hasCompressionStream()) return null;
      json = new TextDecoder().decode(await through(bytes, new DecompressionStream("deflate-raw")));
    } else if (marker === MARKER_PLAIN) {
      json = new TextDecoder().decode(bytes);
    } else {
      return null;
    }
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const fields = {};
    for (const [key, raw] of Object.entries(parsed)) {
      if (raw === null || raw === void 0) continue;
      if (typeof raw === "object") continue;
      fields[key] = String(raw);
    }
    return fields;
  } catch {
    return null;
  }
}
function fieldsToParams(fields) {
  const params = {};
  for (const field of SHARE_FIELDS) {
    const value = fields[field];
    if (value !== void 0 && value !== "") params[paramName(field)] = value;
  }
  return params;
}
async function readFields(params) {
  const index = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(params)) {
    index.set(key.trim().toLowerCase(), value);
  }
  const packed = index.get(PACKED_PARAM);
  const base = packed ? await unpackFields(packed) : null;
  const fields = base ? { ...base } : {};
  let sawReadable = false;
  for (const field of SHARE_FIELDS) {
    const key = paramName(field).toLowerCase();
    if (!index.has(key)) continue;
    sawReadable = true;
    const value = index.get(key);
    if (field === "v" && value.trim() === "") continue;
    fields[field] = value;
  }
  if (!base && !sawReadable) return null;
  return fields;
}
function assemble(base, params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) search.set(key, value);
  const query = search.toString();
  if (!query) return base;
  return `${base}${base.includes("?") ? "&" : "?"}${query}`;
}
async function buildShareUrl(base, carry, fields, options = {}) {
  const first = await assembleBest(base, carry, fields);
  const threshold = options.shrinkAbove ?? URL_LIMIT_LENGTH;
  if (!options.shrink || first.length <= threshold) return first;
  const shrunkFields = options.shrink(fields);
  if (shrunkFields === fields) return first;
  const second = await assembleBest(base, carry, shrunkFields);
  if (second.length >= first.length) return first;
  return { ...second, shrunk: true, unshrunkLength: first.length };
}
async function assembleBest(base, carry, fields) {
  const readableUrl2 = assemble(base, { ...carry, ...fieldsToParams(fields) });
  const readable = {
    url: readableUrl2,
    format: "readable",
    length: readableUrl2.length,
    readableLength: readableUrl2.length,
    shrunk: false,
    unshrunkLength: readableUrl2.length
  };
  if (readableUrl2.length <= READABLE_URL_MAX) return readable;
  const packedUrl = assemble(base, { ...carry, [PACKED_PARAM]: await packFields(fields) });
  if (packedUrl.length >= readableUrl2.length) return readable;
  return {
    url: packedUrl,
    format: "packed",
    length: packedUrl.length,
    readableLength: readableUrl2.length,
    shrunk: false,
    unshrunkLength: packedUrl.length
  };
}
function fieldsToJson(fields) {
  const ordered = {};
  for (const field of SHARE_FIELDS) {
    if (fields[field] !== void 0) ordered[field] = fields[field];
  }
  return JSON.stringify(ordered, null, 2);
}
async function readPastedState(text) {
  const input = text.trim();
  if (!input) return null;
  if (/^https?:\/\//i.test(input) || input.startsWith("?") || /^erd[A-Za-z]*=/i.test(input)) {
    const query = input.includes("?") ? input.slice(input.indexOf("?") + 1) : input.replace(/^\?/, "");
    const params = {};
    for (const [key, value] of new URLSearchParams(query)) params[key] = value;
    return readFields(params);
  }
  if (input.startsWith("{")) {
    try {
      const parsed = JSON.parse(input);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      const fields = {};
      for (const [key, raw] of Object.entries(parsed)) {
        if (raw === null || raw === void 0 || typeof raw === "object") continue;
        fields[key] = String(raw);
      }
      return Object.keys(fields).length > 0 ? fields : null;
    } catch {
      return null;
    }
  }
  return unpackFields(input);
}
var SHARE_PARAM_NAMES = Object.fromEntries(
  SHARE_FIELDS.map((field) => [field, paramName(field)])
);

// src/services/sqlDdl.ts
var PROTOTYPE_QUALIFIER = "Prototype";
function tokenize(source, issues) {
  const tokens = [];
  let i = 0;
  let line = 1;
  const isWordStart = (c) => /[A-Za-z_]/.test(c);
  const isWordChar = (c) => /[A-Za-z0-9_$]/.test(c);
  while (i < source.length) {
    const c = source[i];
    if (c === "\n") {
      line++;
      i++;
      continue;
    }
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === "-" && source[i + 1] === "-") {
      while (i < source.length && source[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && source[i + 1] === "*") {
      const start = line;
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) {
        if (source[i] === "\n") line++;
        i++;
      }
      if (i >= source.length) {
        issues.push({ line: start, severity: "warning", message: "Unterminated block comment." });
      }
      i += 2;
      continue;
    }
    if (c === "'") {
      const start = line;
      i++;
      let text = "";
      let closed = false;
      while (i < source.length) {
        const s = source[i];
        if (s === "\\" && i + 1 < source.length) {
          text += source[i + 1];
          if (source[i + 1] === "\n") line++;
          i += 2;
          continue;
        }
        if (s === "'" && source[i + 1] === "'") {
          text += "'";
          i += 2;
          continue;
        }
        if (s === "'") {
          closed = true;
          i++;
          break;
        }
        if (s === "\n") line++;
        text += s;
        i++;
      }
      if (!closed) {
        issues.push({ line: start, severity: "warning", message: "Unterminated string literal." });
      }
      tokens.push({ kind: "string", text, upper: "", quoted: false, line: start });
      continue;
    }
    if (c === "$" && source[i + 1] === "$") {
      const start = line;
      i += 2;
      const end = source.indexOf("$$", i);
      const text = end === -1 ? source.slice(i) : source.slice(i, end);
      line += (text.match(/\n/g) ?? []).length;
      if (end === -1) {
        issues.push({ line: start, severity: "warning", message: "Unterminated $$ string." });
        i = source.length;
      } else {
        i = end + 2;
      }
      tokens.push({ kind: "string", text, upper: "", quoted: false, line: start });
      continue;
    }
    if (c === '"') {
      const start = line;
      i++;
      let text = "";
      let closed = false;
      while (i < source.length) {
        const s = source[i];
        if (s === '"' && source[i + 1] === '"') {
          text += '"';
          i += 2;
          continue;
        }
        if (s === '"') {
          closed = true;
          i++;
          break;
        }
        if (s === "\n") line++;
        text += s;
        i++;
      }
      if (!closed) {
        issues.push({ line: start, severity: "warning", message: "Unterminated quoted identifier." });
      }
      tokens.push({ kind: "word", text, upper: text.toUpperCase(), quoted: true, line: start });
      continue;
    }
    if (/[0-9]/.test(c)) {
      let text = "";
      while (i < source.length && /[0-9.]/.test(source[i])) {
        text += source[i];
        i++;
      }
      tokens.push({ kind: "number", text, upper: text, quoted: false, line });
      continue;
    }
    if (isWordStart(c)) {
      let text = "";
      while (i < source.length && isWordChar(source[i])) {
        text += source[i];
        i++;
      }
      tokens.push({ kind: "word", text: text.toUpperCase(), upper: text.toUpperCase(), quoted: false, line });
      continue;
    }
    tokens.push({ kind: "punct", text: c, upper: c, quoted: false, line });
    i++;
  }
  return tokens;
}
function splitStatements(tokens) {
  const statements = [];
  let current = [];
  for (const token of tokens) {
    if (token.kind === "punct" && token.text === ";") {
      if (current.length) statements.push(current);
      current = [];
    } else {
      current.push(token);
    }
  }
  if (current.length) statements.push(current);
  return statements;
}
function renderTokens(tokens) {
  let out = "";
  for (const token of tokens) {
    const text = token.kind === "string" ? `'${token.text}'` : token.text;
    if (out === "") {
      out = text;
    } else if (text === "(" || text === ")" || text === "," || text === ".") {
      out += text;
    } else if (out.endsWith("(") || out.endsWith(".")) {
      out += text;
    } else {
      out += ` ${text}`;
    }
  }
  return out;
}
var Cursor = class {
  i = 0;
  tokens;
  constructor(tokens) {
    this.tokens = tokens;
  }
  get done() {
    return this.i >= this.tokens.length;
  }
  peek(offset = 0) {
    return this.tokens[this.i + offset];
  }
  next() {
    return this.tokens[this.i++];
  }
  /** Consume the next token if it is the given unquoted keyword. */
  tryWord(word) {
    const t = this.peek();
    if (t && t.kind === "word" && !t.quoted && t.upper === word) {
      this.i++;
      return true;
    }
    return false;
  }
  /** Consume a run of keywords; false (and no consumption) unless all match. */
  tryWords(...words) {
    for (let o = 0; o < words.length; o++) {
      const t = this.peek(o);
      if (!t || t.kind !== "word" || t.quoted || t.upper !== words[o]) return false;
    }
    this.i += words.length;
    return true;
  }
  isWord(word, offset = 0) {
    const t = this.peek(offset);
    return Boolean(t && t.kind === "word" && !t.quoted && t.upper === word);
  }
  isPunct(char, offset = 0) {
    const t = this.peek(offset);
    return Boolean(t && t.kind === "punct" && t.text === char);
  }
  line() {
    return this.peek()?.line ?? this.tokens[this.tokens.length - 1]?.line ?? 1;
  }
};
function readQualifiedName(cursor) {
  const first = cursor.peek();
  if (!first || first.kind !== "word") return null;
  cursor.next();
  const parts = [first.text];
  while (cursor.isPunct(".")) {
    cursor.next();
    const part = cursor.peek();
    if (!part || part.kind !== "word") break;
    cursor.next();
    parts.push(part.text);
  }
  return parts;
}
function readColumnList(cursor) {
  if (!cursor.isPunct("(")) return null;
  cursor.next();
  const columns = [];
  while (!cursor.done && !cursor.isPunct(")")) {
    const t = cursor.next();
    if (t.kind === "word") columns.push(t.text);
  }
  cursor.next();
  return columns;
}
function consumeToElementEnd(cursor) {
  const consumed = [];
  let depth = 0;
  while (!cursor.done) {
    if (depth === 0 && (cursor.isPunct(",") || cursor.isPunct(")"))) break;
    const t = cursor.next();
    if (t.kind === "punct" && t.text === "(") depth++;
    if (t.kind === "punct" && t.text === ")") depth--;
    consumed.push(t);
  }
  return consumed;
}
var canonical = (parts) => parts.join(".");
var DEFAULT_TERMINATORS = /* @__PURE__ */ new Set([
  "NOT",
  "COMMENT",
  "PRIMARY",
  "UNIQUE",
  "CONSTRAINT",
  "REFERENCES",
  "COLLATE",
  "AUTOINCREMENT",
  "IDENTITY",
  "MASKING",
  "TAG",
  "CHECK",
  "WITH"
]);
function readTypeSuffix(cursor) {
  if (cursor.tryWord("PRECISION")) return " PRECISION";
  if (cursor.tryWord("VARYING")) return " VARYING";
  if (cursor.tryWords("WITH", "LOCAL", "TIME", "ZONE")) return " WITH LOCAL TIME ZONE";
  if (cursor.tryWords("WITH", "TIME", "ZONE")) return " WITH TIME ZONE";
  if (cursor.tryWords("WITHOUT", "TIME", "ZONE")) return " WITHOUT TIME ZONE";
  return "";
}
function parseColumnDefinition(cursor, issues) {
  const nameToken = cursor.peek();
  if (!nameToken || nameToken.kind !== "word") {
    consumeToElementEnd(cursor);
    return null;
  }
  cursor.next();
  const typeToken = cursor.peek();
  if (!typeToken || typeToken.kind !== "word") {
    issues.push({
      line: nameToken.line,
      severity: "warning",
      message: `Column "${nameToken.text}" has no readable type \u2014 skipped.`
    });
    consumeToElementEnd(cursor);
    return null;
  }
  cursor.next();
  let type = typeToken.text + readTypeSuffix(cursor);
  if (cursor.isPunct("(")) {
    cursor.next();
    const args2 = [];
    while (!cursor.done && !cursor.isPunct(")")) {
      const t = cursor.next();
      if (t.kind !== "punct") args2.push(t.text);
    }
    cursor.next();
    type += `(${args2.join(",")})`;
  }
  const column = {
    name: nameToken.text,
    type,
    pkInline: false,
    ukInline: false,
    references: null
  };
  while (!cursor.done && !cursor.isPunct(",") && !cursor.isPunct(")")) {
    if (cursor.tryWords("NOT", "NULL")) {
      column.required = true;
      continue;
    }
    if (cursor.tryWord("NULL")) {
      column.required = false;
      continue;
    }
    if (cursor.tryWord("DEFAULT")) {
      if (cursor.tryWord("NULL")) {
        column.default = "NULL";
        continue;
      }
      const expr = [];
      let depth = 0;
      while (!cursor.done) {
        const t = cursor.peek();
        if (depth === 0) {
          if (t.kind === "punct" && (t.text === "," || t.text === ")") || t.kind === "word" && !t.quoted && DEFAULT_TERMINATORS.has(t.upper)) {
            break;
          }
        }
        if (t.kind === "punct" && t.text === "(") depth++;
        if (t.kind === "punct" && t.text === ")") depth--;
        expr.push(cursor.next());
      }
      column.default = renderTokens(expr);
      continue;
    }
    if (cursor.tryWord("COMMENT")) {
      const value = cursor.peek();
      if (value?.kind === "string") {
        column.comment = value.text;
        cursor.next();
      }
      continue;
    }
    if (cursor.tryWords("PRIMARY", "KEY")) {
      column.pkInline = true;
      continue;
    }
    if (cursor.tryWord("UNIQUE")) {
      column.ukInline = true;
      continue;
    }
    if (cursor.tryWord("REFERENCES")) {
      const table = readQualifiedName(cursor);
      if (table) {
        const cols = readColumnList(cursor);
        column.references = { table, column: cols?.[0] ?? null };
      }
      continue;
    }
    if (cursor.tryWord("CONSTRAINT")) {
      cursor.next();
      continue;
    }
    if (cursor.tryWord("COLLATE")) {
      cursor.next();
      continue;
    }
    if (cursor.tryWord("CHECK")) {
      if (cursor.isPunct("(")) consumeBalanced(cursor);
      continue;
    }
    if (cursor.tryWord("AUTOINCREMENT") || cursor.tryWord("IDENTITY")) {
      if (cursor.isPunct("(")) consumeBalanced(cursor);
      continue;
    }
    cursor.next();
  }
  return column;
}
function consumeBalanced(cursor) {
  let depth = 0;
  while (!cursor.done) {
    const t = cursor.next();
    if (t.kind === "punct" && t.text === "(") depth++;
    if (t.kind === "punct" && t.text === ")") {
      depth--;
      if (depth === 0) return;
    }
  }
}
function parseTableConstraint(cursor, name, target, issues) {
  const line = cursor.line();
  if (cursor.tryWords("PRIMARY", "KEY")) {
    const columns = readColumnList(cursor) ?? [];
    target.primaryKey = { name, columns };
  } else if (cursor.tryWord("UNIQUE")) {
    const columns = readColumnList(cursor) ?? [];
    target.uniques.push({ name, columns });
  } else if (cursor.tryWords("FOREIGN", "KEY")) {
    const columns = readColumnList(cursor) ?? [];
    if (!cursor.tryWord("REFERENCES")) {
      issues.push({
        line,
        severity: "warning",
        message: "FOREIGN KEY without REFERENCES \u2014 constraint skipped."
      });
      consumeToElementEnd(cursor);
      return;
    }
    const refTable = readQualifiedName(cursor);
    const refColumns = readColumnList(cursor) ?? [];
    if (refTable) {
      target.foreignKeys.push({ name, columns, refTable, refColumns, line });
    }
  } else {
    issues.push({
      line,
      severity: "info",
      message: `Constraint${name ? ` ${name}` : ""} of an unrecognised kind \u2014 skipped.`
    });
  }
  consumeToElementEnd(cursor);
}
function parseCreateTable(cursor, issues) {
  const line = cursor.line();
  const nameParts = readQualifiedName(cursor);
  if (!nameParts) {
    issues.push({ line, severity: "warning", message: "CREATE TABLE without a readable name \u2014 skipped." });
    return null;
  }
  const table = {
    nameParts,
    kind: "Table",
    columns: [],
    primaryKey: null,
    uniques: [],
    foreignKeys: [],
    line
  };
  if (cursor.isWord("AS") || cursor.isWord("LIKE") || cursor.isWord("CLONE")) {
    issues.push({
      line,
      severity: "warning",
      message: `${canonical(nameParts)} is CREATE TABLE ${cursor.peek().upper} \u2014 its columns are not in the DDL, so the card renders empty.`
    });
    return table;
  }
  if (!cursor.isPunct("(")) {
    issues.push({
      line,
      severity: "warning",
      message: `${canonical(nameParts)}: expected a column list \u2014 table rendered without columns.`
    });
    return table;
  }
  cursor.next();
  while (!cursor.done && !cursor.isPunct(")")) {
    let constraintName = null;
    if (cursor.tryWord("CONSTRAINT")) {
      constraintName = cursor.next()?.text ?? null;
    }
    if (constraintName !== null || cursor.isWord("PRIMARY") || cursor.isWord("UNIQUE") || cursor.isWord("FOREIGN")) {
      parseTableConstraint(cursor, constraintName, table, issues);
    } else {
      const column = parseColumnDefinition(cursor, issues);
      if (column) table.columns.push(column);
    }
    if (cursor.isPunct(",")) cursor.next();
  }
  cursor.next();
  while (!cursor.done) {
    if (cursor.tryWord("COMMENT")) {
      if (cursor.isPunct("=")) cursor.next();
      const value = cursor.peek();
      if (value?.kind === "string") {
        table.comment = value.text;
        cursor.next();
      }
      continue;
    }
    cursor.next();
  }
  return table;
}
function parseCreateView(cursor, materialized, issues) {
  const line = cursor.line();
  const nameParts = readQualifiedName(cursor);
  if (!nameParts) {
    issues.push({ line, severity: "warning", message: "CREATE VIEW without a readable name \u2014 skipped." });
    return null;
  }
  if (cursor.isPunct("(")) consumeBalanced(cursor);
  let comment;
  while (!cursor.done && !cursor.isWord("AS")) {
    if (cursor.tryWord("COMMENT")) {
      if (cursor.isPunct("=")) cursor.next();
      const value = cursor.peek();
      if (value?.kind === "string") {
        comment = value.text;
        cursor.next();
      }
      continue;
    }
    cursor.next();
  }
  cursor.next();
  const definition = [];
  while (!cursor.done) definition.push(cursor.next());
  return {
    nameParts,
    kind: materialized ? "Materialized view" : "View",
    comment,
    columns: [],
    primaryKey: null,
    uniques: [],
    foreignKeys: [],
    viewDefinition: renderTokens(definition),
    line
  };
}
function resolveObject(objects, parts) {
  if (parts.length === 0) return null;
  const target = canonical(parts).toUpperCase();
  const exact = objects.find((o) => canonical(o.nameParts).toUpperCase() === target);
  if (exact) return exact;
  const last = parts[parts.length - 1].toUpperCase();
  const byName = objects.filter(
    (o) => o.nameParts[o.nameParts.length - 1].toUpperCase() === last
  );
  return byName.length === 1 ? byName[0] : null;
}
function parseAlterTable(cursor, objects, issues) {
  const line = cursor.line();
  cursor.tryWords("IF", "EXISTS");
  const nameParts = readQualifiedName(cursor);
  if (!nameParts) {
    issues.push({ line, severity: "warning", message: "ALTER TABLE without a readable name \u2014 skipped." });
    return false;
  }
  const table = resolveObject(objects, nameParts);
  if (!table) {
    issues.push({
      line,
      severity: "warning",
      message: `ALTER TABLE ${canonical(nameParts)}: table is not declared in this prototype \u2014 skipped.`
    });
    return false;
  }
  if (!cursor.tryWord("ADD")) {
    issues.push({
      line,
      severity: "info",
      message: `ALTER TABLE ${canonical(nameParts)}: only ADD CONSTRAINT / ADD COLUMN contribute to the map \u2014 skipped.`
    });
    return false;
  }
  let contributed = false;
  const parenthesized = cursor.isPunct("(");
  if (parenthesized) cursor.next();
  for (; ; ) {
    let constraintName = null;
    if (cursor.tryWord("CONSTRAINT")) {
      constraintName = cursor.next()?.text ?? null;
    }
    if (constraintName !== null || cursor.isWord("PRIMARY") || cursor.isWord("UNIQUE") || cursor.isWord("FOREIGN")) {
      parseTableConstraint(cursor, constraintName, table, issues);
      contributed = true;
    } else {
      cursor.tryWord("COLUMN");
      cursor.tryWords("IF", "NOT", "EXISTS");
      const column = parseColumnDefinition(cursor, issues);
      if (column) {
        table.columns.push(column);
        contributed = true;
      }
    }
    if (!cursor.isPunct(",")) break;
    cursor.next();
    cursor.tryWord("ADD");
  }
  if (parenthesized && cursor.isPunct(")")) cursor.next();
  return contributed;
}
function parseCommentOn(cursor, objects, issues) {
  const line = cursor.line();
  const onColumn = cursor.tryWord("COLUMN");
  if (!onColumn && !cursor.tryWord("TABLE") && !cursor.tryWord("VIEW")) {
    issues.push({ line, severity: "info", message: "COMMENT ON <object> of an unsupported kind \u2014 skipped." });
    return false;
  }
  const parts = readQualifiedName(cursor);
  if (!parts || !cursor.tryWord("IS")) {
    issues.push({ line, severity: "warning", message: "COMMENT ON without a readable target \u2014 skipped." });
    return false;
  }
  const value = cursor.peek();
  const text = value?.kind === "string" ? value.text : null;
  if (text === null) {
    issues.push({ line, severity: "warning", message: "COMMENT ON without a string value \u2014 skipped." });
    return false;
  }
  if (onColumn) {
    if (parts.length < 2) {
      issues.push({
        line,
        severity: "warning",
        message: `COMMENT ON COLUMN ${canonical(parts)}: needs a table-qualified name (table.column) \u2014 skipped.`
      });
      return false;
    }
    const columnName = parts[parts.length - 1];
    const table = resolveObject(objects, parts.slice(0, -1));
    const column = table?.columns.find((c) => c.name.toUpperCase() === columnName.toUpperCase());
    if (!column) {
      issues.push({
        line,
        severity: "warning",
        message: `COMMENT ON COLUMN ${canonical(parts)}: no such prototype column \u2014 skipped.`
      });
      return false;
    }
    column.comment = text;
  } else {
    const table = resolveObject(objects, parts);
    if (!table) {
      issues.push({
        line,
        severity: "warning",
        message: `COMMENT ON TABLE ${canonical(parts)}: no such prototype table \u2014 skipped.`
      });
      return false;
    }
    table.comment = text;
  }
  return true;
}
var CREATE_MODIFIERS = /* @__PURE__ */ new Set([
  "OR",
  "REPLACE",
  "LOCAL",
  "GLOBAL",
  "TEMP",
  "TEMPORARY",
  "TRANSIENT",
  "VOLATILE",
  "SECURE",
  "RECURSIVE",
  "DYNAMIC",
  "ICEBERG",
  "EXTERNAL",
  "HYBRID"
]);
function dispatchStatement(statement, objects, issues) {
  const cursor = new Cursor(statement);
  const first = cursor.peek();
  if (!first) return false;
  if (cursor.tryWord("CREATE")) {
    let materialized = false;
    while (!cursor.done && cursor.peek().kind === "word" && CREATE_MODIFIERS.has(cursor.peek().upper)) {
      cursor.next();
    }
    if (cursor.tryWord("MATERIALIZED")) materialized = true;
    if (cursor.tryWord("TABLE")) {
      cursor.tryWords("IF", "NOT", "EXISTS");
      const table = parseCreateTable(cursor, issues);
      if (table) objects.push(table);
      return Boolean(table);
    }
    if (cursor.tryWord("VIEW")) {
      cursor.tryWords("IF", "NOT", "EXISTS");
      const view = parseCreateView(cursor, materialized, issues);
      if (view) objects.push(view);
      return Boolean(view);
    }
    issues.push({
      line: first.line,
      severity: "info",
      message: `Skipped: CREATE ${cursor.peek()?.upper ?? "?"} \u2014 only tables and views draw on the map.`
    });
    return false;
  }
  if (cursor.tryWords("ALTER", "TABLE")) {
    return parseAlterTable(cursor, objects, issues);
  }
  if (cursor.tryWords("COMMENT", "ON")) {
    return parseCommentOn(cursor, objects, issues);
  }
  const label = renderTokens(statement.slice(0, 3));
  issues.push({
    line: first.line,
    severity: "info",
    message: `Skipped: ${label}${statement.length > 3 ? " \u2026" : ""} \u2014 not DDL this prototype view can draw.`
  });
  return false;
}
var AUDIT_COLUMNS = /* @__PURE__ */ new Set([
  "CREATED_BY",
  "CREATED_ON",
  "MODIFIED_BY",
  "MODIFIED_ON",
  "CAPTURED_BY",
  "CAPTURED_ON"
]);
function buildPrototypeMap(objects, issues) {
  const entities = objects.map((object) => {
    const pkColumns = /* @__PURE__ */ new Set([
      ...(object.primaryKey?.columns ?? []).map((c) => c.toUpperCase()),
      ...object.columns.filter((c) => c.pkInline).map((c) => c.name.toUpperCase())
    ]);
    const ukColumns = /* @__PURE__ */ new Set([
      ...object.uniques.flatMap((u) => u.columns).map((c) => c.toUpperCase()),
      ...object.columns.filter((c) => c.ukInline).map((c) => c.name.toUpperCase())
    ]);
    const fkColumns = /* @__PURE__ */ new Set([
      ...object.foreignKeys.flatMap((fk) => fk.columns).map((c) => c.toUpperCase()),
      ...object.columns.filter((c) => c.references).map((c) => c.name.toUpperCase())
    ]);
    const columns = object.columns.map((column) => ({
      name: column.name,
      type: column.type,
      pk: pkColumns.has(column.name.toUpperCase()) || void 0,
      uk: ukColumns.has(column.name.toUpperCase()) || void 0,
      fk: fkColumns.has(column.name.toUpperCase()) || void 0,
      required: column.required,
      default: column.default,
      audit: AUDIT_COLUMNS.has(column.name.toUpperCase()) || void 0,
      comment: column.comment
    }));
    const constraints = [];
    if (object.primaryKey) {
      constraints.push(`PRIMARY KEY ${object.primaryKey.name ?? `(${object.primaryKey.columns.join(", ")})`}`);
    }
    for (const unique of object.uniques) {
      constraints.push(`UNIQUE ${unique.name ?? `(${unique.columns.join(", ")})`}`);
    }
    for (const fk of object.foreignKeys) {
      constraints.push(`FOREIGN KEY ${fk.name ?? `(${fk.columns.join(", ")})`} \u2192 ${canonical(fk.refTable)}`);
    }
    const qualifier = object.nameParts.length > 1 ? object.nameParts.slice(0, -1).join(".") : PROTOTYPE_QUALIFIER;
    return {
      id: canonical(object.nameParts),
      name: object.nameParts[object.nameParts.length - 1],
      qualifier,
      kind: object.kind,
      // A prototype is by definition yours to build — primary, always.
      tone: "primary",
      badge: "not created yet",
      summary: object.comment,
      columns,
      constraints: constraints.length ? constraints : void 0
    };
  });
  const edges = [];
  let edgeSeq = 0;
  for (const object of objects) {
    const childId = canonical(object.nameParts);
    const allFks = [
      ...object.foreignKeys,
      ...object.columns.filter((c) => c.references).map((c) => ({
        name: null,
        columns: [c.name],
        refTable: c.references.table,
        refColumns: c.references.column ? [c.references.column] : [],
        line: object.line
      }))
    ];
    for (const fk of allFks) {
      const parent = resolveObject(objects, fk.refTable);
      if (!parent) {
        issues.push({
          line: fk.line,
          severity: "warning",
          message: `${object.nameParts[object.nameParts.length - 1]} references ${canonical(fk.refTable)}, which is not declared in this prototype \u2014 edge dropped. If it is a live table, bridge it onto the canvas instead.`
        });
        continue;
      }
      const parentId = canonical(parent.nameParts);
      const childColumnName = fk.columns[0];
      const childColumn = object.columns.find(
        (c) => c.name.toUpperCase() === (childColumnName ?? "").toUpperCase()
      );
      const parentColumn = fk.refColumns[0] ?? parent.primaryKey?.columns[0] ?? parent.columns.find((c) => c.pkInline)?.name;
      const nullable = childColumn?.required !== true;
      const uniqueFk = Boolean(
        childColumn && (childColumn.ukInline || childColumn.pkInline || object.uniques.some(
          (u) => u.columns.length === 1 && u.columns[0].toUpperCase() === childColumn.name.toUpperCase()
        ) || object.primaryKey?.columns.length === 1 && object.primaryKey.columns[0].toUpperCase() === childColumn.name.toUpperCase())
      );
      edges.push({
        id: `proto-fk:${fk.name ?? `${edgeSeq++}`}:${childId}`,
        kind: "reference",
        from: {
          entity: parentId,
          column: parentColumn ?? void 0,
          cardinality: nullable ? "zero-or-one" : "one"
        },
        to: {
          entity: childId,
          column: childColumnName ?? void 0,
          cardinality: uniqueFk ? "zero-or-one" : "many"
        }
      });
    }
  }
  for (const view of objects) {
    if (!view.viewDefinition) continue;
    const viewId = canonical(view.nameParts);
    for (const source of objects) {
      const sourceId = canonical(source.nameParts);
      if (sourceId === viewId) continue;
      const name = source.nameParts[source.nameParts.length - 1];
      const pattern = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      if (!pattern.test(view.viewDefinition)) continue;
      edges.push({
        id: `proto-lineage:${sourceId}->${viewId}`,
        kind: "lineage",
        from: { entity: sourceId },
        to: { entity: viewId }
      });
    }
  }
  const columnCount = entities.reduce((sum, e) => sum + e.columns.length, 0);
  const undocumented = entities.reduce(
    (sum, e) => sum + e.columns.filter((c) => !c.comment).length,
    0
  );
  const skipped = issues.filter((i) => i.severity === "info").length;
  const warnings2 = issues.filter((i) => i.severity === "warning").length;
  return {
    title: "Prototype",
    subtitle: "Parsed from SQL \u2014 nothing here exists yet",
    entities,
    edges,
    overview: {
      summary: `${entities.length} object${entities.length === 1 ? "" : "s"} parsed from the supplied DDL. NOTHING HERE EXISTS: the SQL was parsed in the browser and never executed. Making it real is a reviewed, numbered script in docs/sql/ \u2014 never this app.`,
      figures: [
        { value: String(entities.length), note: "objects parsed from the DDL" },
        { value: String(columnCount), note: "columns parsed" },
        {
          value: String(undocumented),
          note: "columns with no COMMENT \u2014 write them now, while the schema is still cheap to change",
          warn: undocumented > 0
        },
        ...skipped + warnings2 > 0 ? [
          {
            value: String(skipped + warnings2),
            note: "statements or fragments the parser could not draw \u2014 listed in the prototype panel",
            warn: warnings2 > 0
          }
        ] : []
      ],
      notes: [
        "This is a PROTOTYPE. The SQL is parsed client-side and never executed anywhere.",
        "Declared keys draw as solid connectors \u2014 remember Snowflake will not enforce them once real.",
        "Bridge live Dataverse tables onto the canvas to design the seam between the new schema and the platform."
      ]
    }
  };
}
function parseSqlDdl(source) {
  const issues = [];
  const objects = [];
  const tokens = tokenize(source, issues);
  const statements = splitStatements(tokens);
  let parsedCount = 0;
  for (const statement of statements) {
    try {
      if (dispatchStatement(statement, objects, issues)) parsedCount++;
    } catch (error) {
      issues.push({
        line: statement[0]?.line ?? 1,
        severity: "warning",
        message: `Statement could not be parsed (${error instanceof Error ? error.message : String(error)}) \u2014 skipped.`
      });
    }
  }
  const map = buildPrototypeMap(objects, issues);
  return {
    map,
    statementCount: statements.length,
    parsedCount,
    issues
  };
}
var TIGHT_PUNCTUATION = /* @__PURE__ */ new Set(["(", ")", ",", ";", ".", "="]);
function skipTrivia(source, from) {
  let i = from;
  for (; ; ) {
    if (i >= source.length) return i;
    const c = source[i];
    if (/\s/.test(c)) {
      i += 1;
      continue;
    }
    if (c === "-" && source[i + 1] === "-") {
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }
    if (c === "/" && source[i + 1] === "*") {
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    return i;
  }
}
function readLiteralVerbatim(source, from) {
  let i = from + 1;
  let text = "'";
  while (i < source.length) {
    if (source[i] === "\\" && i + 1 < source.length) {
      text += source.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (source[i] === "'" && source[i + 1] === "'") {
      text += "''";
      i += 2;
      continue;
    }
    text += source[i];
    if (source[i] === "'") {
      i += 1;
      break;
    }
    i += 1;
  }
  return { text, end: i };
}
function minifyDdl(source, options = {}) {
  const keepDocs = options.docs !== false;
  const isWordChar = (c) => /[A-Za-z0-9_$]/.test(c);
  let out = "";
  let i = 0;
  const last = () => out[out.length - 1] ?? "";
  while (i < source.length) {
    const c = source[i];
    if (c === "-" && source[i + 1] === "-") {
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }
    if (c === "/" && source[i + 1] === "*") {
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    if (/\s/.test(c)) {
      while (i < source.length && /\s/.test(source[i])) i += 1;
      const next = source[i];
      if (out !== "" && last() !== "\n" && !TIGHT_PUNCTUATION.has(last()) && i < source.length && !TIGHT_PUNCTUATION.has(next)) {
        out += " ";
      }
      continue;
    }
    if (c === "'") {
      const literal = readLiteralVerbatim(source, i);
      out += literal.text;
      i = literal.end;
      continue;
    }
    if (c === "$" && source[i + 1] === "$") {
      const end = source.indexOf("$$", i + 2);
      const stop = end === -1 ? source.length : end + 2;
      out += source.slice(i, stop);
      i = stop;
      continue;
    }
    if (c === '"') {
      let text = '"';
      i += 1;
      while (i < source.length) {
        if (source[i] === '"' && source[i + 1] === '"') {
          text += '""';
          i += 2;
          continue;
        }
        text += source[i];
        if (source[i] === '"') {
          i += 1;
          break;
        }
        i += 1;
      }
      out += text;
      continue;
    }
    if (isWordChar(c)) {
      let word = "";
      while (i < source.length && isWordChar(source[i])) {
        word += source[i];
        i += 1;
      }
      if (!keepDocs && word.toUpperCase() === "COMMENT") {
        const after = skipTrivia(source, i);
        if (source.slice(after, after + 2).toUpperCase() === "ON" && !isWordChar(source[after + 2] ?? "")) {
          let j = after;
          while (j < source.length && source[j] !== ";") {
            if (source[j] === "'") {
              j = readLiteralVerbatim(source, j).end;
              continue;
            }
            j += 1;
          }
          i = j < source.length ? j + 1 : j;
          if (last() === " ") out = out.slice(0, -1);
          continue;
        }
        const equals = source[after] === "=" ? skipTrivia(source, after + 1) : after;
        if (source[equals] === "'") {
          i = readLiteralVerbatim(source, equals).end;
          if (last() === " ") out = out.slice(0, -1);
          continue;
        }
      }
      out += word;
      continue;
    }
    if (TIGHT_PUNCTUATION.has(c) && last() === " ") out = out.slice(0, -1);
    out += c;
    i += 1;
    if (c === ";") out += "\n";
  }
  return out.trim();
}

// src/features/schema-map/utils/shareShrink.ts
function shrinkShareFields(fields, options = {}) {
  const sql = fields.sql;
  if (!sql || !sql.trim()) return fields;
  const minified = minifyDdl(sql, { docs: !options.dropDocs });
  if (minified.length >= sql.length) return fields;
  return { ...fields, sql: minified };
}
function ddlShrinker(options = {}) {
  return (fields) => shrinkShareFields(fields, options);
}

// scripts/share-link-main.mjs
var BUILD = true ? JSON.parse('{"builtAt":"2026-08-10","repoRoot":"C:\\\\Users\\\\JamersonClifton\\\\Documents\\\\Code Apps\\\\scx_aer_us_erd-visualizer"}') : null;
var HERE = path.dirname(fileURLToPath(import.meta.url));
var REPO_ROOT = BUILD?.repoRoot ?? path.resolve(HERE, "..");
var PLAYER_HOST = "https://apps.powerapps.com";
var PROD_ENVIRONMENT_ID = "e65315ef-7e04-e529-8b06-70df9cb9ec45";
var PROD_APP_ID = "81e6dd07-1fa4-43fb-85c6-ab5269fa2d80";
var PROD_BASE = `${PLAYER_HOST}/play/e/${PROD_ENVIRONMENT_ID}/a/${PROD_APP_ID}`;
function readJson(full) {
  if (!full || !existsSync(full)) return null;
  try {
    return JSON.parse(readFileSync(full, "utf8"));
  } catch {
    return null;
  }
}
var CONFIG_FILE = path.join(HERE, "share-link.config.json");
function resolveBase(override) {
  if (override) return { url: override, from: "--base" };
  if (process.env.ERD_VISUALIZER_URL) {
    return { url: process.env.ERD_VISUALIZER_URL, from: "$ERD_VISUALIZER_URL" };
  }
  const config = readJson(CONFIG_FILE);
  if (config?.baseUrl) return { url: config.baseUrl, from: "share-link.config.json" };
  return { url: PROD_BASE, from: "Prod app (built in)" };
}
function isOverriddenBase(url) {
  return normalizeBase(url) !== normalizeBase(PROD_BASE);
}
function setBase(url) {
  try {
    new URL(url);
  } catch {
    fail(`not a URL: ${url}`);
  }
  mkdirSync(path.dirname(CONFIG_FILE), { recursive: true });
  const config = readJson(CONFIG_FILE) ?? {};
  writeFileSync(CONFIG_FILE, `${JSON.stringify({ ...config, baseUrl: url }, null, 2)}
`, "utf8");
  process.stdout.write(
    `share-link: base URL saved to ${CONFIG_FILE}
            every link from this copy now points at ${url}
`
  );
}
function normalizeBase(url) {
  try {
    const parsed = new URL(url);
    if (!parsed.pathname || parsed.pathname === "") parsed.pathname = "/";
    return parsed.toString().replace(/\?$/, "");
  } catch {
    return url;
  }
}
var FLAGS = /* @__PURE__ */ new Set([
  "dataverse",
  "full",
  "pointer",
  "audit",
  "no-audit",
  "lineage",
  "no-lineage",
  "minify",
  "no-minify",
  "no-docs",
  "json",
  "quiet",
  "help",
  "h",
  "version"
]);
function parseArgs(argv) {
  const args2 = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) {
      args2._.push(token);
      continue;
    }
    const [name, inline] = splitOnce(token.slice(2), "=");
    if (FLAGS.has(name)) {
      args2[name] = true;
      continue;
    }
    const value = inline ?? argv[++i];
    if (value === void 0) fail(`--${name} needs a value`);
    args2[name] = value;
  }
  return args2;
}
function splitOnce(text, separator) {
  const at = text.indexOf(separator);
  return at < 0 ? [text, void 0] : [text.slice(0, at), text.slice(at + 1)];
}
function fail(message) {
  process.stderr.write(`share-link: ${message}
`);
  process.exit(1);
}
function buildState(args2) {
  const sql = readSql(args2);
  const source = sql !== null || args2.rail === "prototype" ? { type: "PROTOTYPE", database: null, schema: null } : args2.dataverse || args2.table ? { type: "DATAVERSE", database: null, schema: args2.table ?? null } : args2.db || args2.schema ? { type: "SNOWFLAKE", database: args2.db ?? null, schema: args2.schema ?? null } : null;
  if (!source && !args2.diagram) {
    fail(
      args2.bridge ? "--bridge needs a map to bridge onto: add --sql/--sql-text for a prototype, or --db and --schema for a Snowflake schema" : "nothing to share \u2014 give --sql/--sql-text, --db/--schema, --dataverse/--table, or --diagram"
    );
  }
  if (source?.type === "SNOWFLAKE" && !(args2.db && args2.schema)) {
    warn("a Snowflake link needs BOTH --db and --schema to draw anything");
  }
  const bridgeable = source?.type === "PROTOTYPE" || source?.type === "SNOWFLAKE";
  const bridgeTables = splitList(args2.bridge);
  const bridgeDropped = splitList(args2.drop);
  if (!bridgeable && (bridgeTables.length || bridgeDropped.length)) {
    warn("--bridge/--drop only apply to a prototype or a Snowflake schema \u2014 dropped from this link");
  }
  return {
    version: SHARE_VERSION,
    source,
    diagramId: args2.diagram ?? null,
    prototype: source?.type === "PROTOTYPE" ? { sql: sql ?? "" } : null,
    bridge: bridgeable && (bridgeTables.length || bridgeDropped.length) ? { tables: bridgeTables, dismissed: bridgeDropped } : null,
    showAudit: args2.audit ? true : args2["no-audit"] ? false : null,
    showLineage: args2.lineage ? true : args2["no-lineage"] ? false : null,
    rail: args2.rail ?? null,
    positions: parsePositions(args2.pos),
    selection: parseSelection(args2.select)
  };
}
function readSql(args2) {
  if (args2["sql-text"] !== void 0) return args2["sql-text"];
  if (args2.sql === void 0) return null;
  const file = path.resolve(process.cwd(), args2.sql);
  if (!existsSync(file)) fail(`no such file: ${args2.sql}`);
  return readFileSync(file, "utf8");
}
function splitList(value) {
  return value ? value.split(",").map((entry) => entry.trim()).filter(Boolean) : [];
}
function parseSelection(value) {
  if (!value) return null;
  const at = value.indexOf("::");
  if (at < 0) return { entityId: value };
  return { entityId: value.slice(0, at), columnName: value.slice(at + 2) };
}
function parsePositions(value) {
  if (!value) return null;
  const positions = {};
  for (const entry of value.split(";")) {
    const at = entry.lastIndexOf(":");
    if (at <= 0) continue;
    const id = entry.slice(0, at).trim();
    const [x, y] = entry.slice(at + 1).split(",").map((n) => Number(n.trim()));
    if (id && Number.isFinite(x) && Number.isFinite(y)) positions[id] = { x, y };
  }
  return Object.keys(positions).length > 0 ? positions : null;
}
function validateAgainstDdl(state, args2) {
  for (const name of state.bridge?.tables ?? []) {
    if (!/^[a-z0-9_]+$/.test(name)) {
      warn(`--bridge "${name}" does not look like a Dataverse logical name (lowercase, underscores, e.g. systemuser or scx_shipment)`);
    }
  }
  if (!state.prototype?.sql.trim()) return null;
  const parse = parseSqlDdl(state.prototype.sql);
  const entities = parse.map.entities;
  if (entities.length === 0) {
    warn("the DDL parsed to NO tables \u2014 this link opens an empty canvas. Check the statements are CREATE TABLE / CREATE VIEW.");
    return parse;
  }
  for (const issue of parse.issues.filter((i) => i.severity === "warning")) {
    warn(`DDL line ${issue.line}: ${issue.message}`);
  }
  const byId = new Map(entities.map((entity) => [entity.id, entity]));
  const known = () => `known ids: ${entities.map((entity) => entity.id).join(", ")}`;
  if (state.selection) {
    const entity = byId.get(state.selection.entityId);
    if (!entity) {
      warn(`--select names "${state.selection.entityId}", which this DDL does not declare \u2014 the app will ignore it. ${known()}`);
    } else if (state.selection.columnName) {
      const column = entity.columns.find((c) => c.name === state.selection.columnName);
      if (!column) {
        warn(`--select names column "${state.selection.columnName}" on ${entity.id}, which is not declared there \u2014 the app will ignore it.`);
      } else if (column.audit && state.showAudit !== true) {
        warn(`${entity.id}.${column.name} is an audit column, and audit columns are HIDDEN by default \u2014 the highlight will not be visible. Add --audit.`);
      }
    }
  }
  for (const id of Object.keys(state.positions ?? {})) {
    if (!byId.has(id)) warn(`--pos places "${id}", which this DDL does not declare \u2014 ignored. ${known()}`);
  }
  return parse;
}
var warnings = [];
function warn(message) {
  warnings.push(message);
}
function describe(state, parse, sentDdlLength2 = null) {
  const lines = [];
  const source = state.source;
  lines.push(
    `source     ${!source ? "(from the diagram)" : source.type === "SNOWFLAKE" ? `snowflake \xB7 ${source.database ?? "?"}.${source.schema ?? "?"}` : source.type === "DATAVERSE" ? (
      // `schema` is the table here, and "all tables" is a real, distinct
      // view — worth naming rather than leaving the line ambiguous.
      `dataverse \xB7 ${source.schema ?? "all tables"}`
    ) : source.type.toLowerCase()}`
  );
  if (state.diagramId) lines.push(`diagram    ${state.diagramId}`);
  if (state.prototype) {
    const sqlLines = state.prototype.sql ? state.prototype.sql.split("\n").length : 0;
    lines.push(
      `ddl        ${state.prototype.sql.length.toLocaleString()} chars \xB7 ${sqlLines} lines` + // What was AUTHORED and what TRAVELLED are different numbers once the
      // DDL has been minified, and the sender is entitled to both.
      (sentDdlLength2 !== null && sentDdlLength2 !== state.prototype.sql.length ? ` \xB7 sent as ${sentDdlLength2.toLocaleString()}` : "") + (parse ? ` \xB7 draws ${parse.map.entities.length} table(s), ${parse.map.edges.length} edge(s)` : "")
    );
  }
  if (state.bridge?.tables.length) {
    lines.push(`bridge     ${state.bridge.tables.join(", ")}`);
  }
  if (state.bridge?.dismissed.length) {
    lines.push(`dropped    ${state.bridge.dismissed.length} suggestion(s)`);
  }
  const view = [
    state.showAudit === null ? null : `audit ${state.showAudit ? "on" : "off"}`,
    state.showLineage === null ? null : `lineage ${state.showLineage ? "on" : "off"}`,
    state.rail ? `rail ${state.rail}` : null
  ].filter(Boolean);
  if (view.length) lines.push(`view       ${view.join(" \xB7 ")}`);
  if (state.positions) lines.push(`positions  ${Object.keys(state.positions).length} card(s)`);
  if (state.selection) {
    lines.push(
      `selection  ${state.selection.entityId}${state.selection.columnName ? `.${state.selection.columnName}` : ""}`
    );
  }
  return lines;
}
function shrinkMode(args2) {
  if (args2["no-docs"] && args2["no-minify"]) {
    fail("--no-docs and --no-minify contradict each other \u2014 --no-docs is a stronger minify");
  }
  if (args2["no-docs"]) return { mode: "always", dropDocs: true };
  if (args2.minify) return { mode: "always", dropDocs: false };
  if (args2["no-minify"]) return { mode: "never", dropDocs: false };
  return { mode: "auto", dropDocs: false };
}
async function generate(args2) {
  const state = buildState(args2);
  const parse = validateAgainstDdl(state, args2);
  const options = {
    view: true,
    positions: Boolean(state.positions),
    selection: Boolean(state.selection),
    pointerOnly: Boolean(args2.pointer)
  };
  const shrink = shrinkMode(args2);
  let fields = toFields(state, options);
  let minifiedTo = null;
  if (shrink.mode === "always" && fields.sql) {
    const compact = minifyDdl(fields.sql, { docs: !shrink.dropDocs });
    if (compact.length < fields.sql.length) {
      minifiedTo = { from: fields.sql.length, to: compact.length };
      fields = { ...fields, sql: compact };
    }
  }
  if (args2.json) {
    process.stdout.write(`${fieldsToJson(fields)}
`);
    return;
  }
  const resolved = resolveBase(args2.base);
  const base = { ...resolved, url: normalizeBase(resolved.url) };
  const forced = args2.format && args2.format !== "auto" ? args2.format : null;
  if (forced && forced !== "readable" && forced !== "packed") {
    fail("--format takes auto, readable or packed");
  }
  let link = await buildShareUrl(base.url, {}, fields, {
    // Explicit modes have already had their say above, so the codec is only
    // asked to rescue an oversize link in AUTO.
    shrink: shrink.mode === "auto" ? ddlShrinker() : void 0
  });
  if (forced === "readable" && link.format === "packed") {
    link = { ...link, url: readableUrl(base.url, fields), format: "readable" };
    link.length = link.url.length;
  } else if (forced === "packed" && link.format === "readable") {
    warn("--format packed ignored: packing this state would make the URL longer");
  }
  const decoded = fromFields(await readFields(paramsOf(link.url)));
  const verified = decoded && sameView(state, decoded, { ...options, dropDocs: shrink.dropDocs });
  if (!verified) fail("internal: the generated link did not decode back to the requested view");
  if (link.shrunk) {
    warn(
      `the DDL was minified to fit \u2014 ${link.unshrunkLength.toLocaleString()} characters as written, ${link.length.toLocaleString()} minified. Comments and indentation are gone from the link; the map it draws is identical. Use --no-minify to keep them, or --json for the DDL as authored.`
    );
  } else if (minifiedTo) {
    warn(
      `DDL minified as asked \u2014 ${minifiedTo.from.toLocaleString()} characters to ${minifiedTo.to.toLocaleString()}${shrink.dropDocs ? ", COMMENT clauses dropped" : ""}.`
    );
  }
  if (link.length > URL_LIMIT_LENGTH) {
    warn(
      `${link.length.toLocaleString()} characters \u2014 past the ${URL_LIMIT_LENGTH.toLocaleString()} limit${link.shrunk || minifiedTo ? ", even minified" : ""}. Link rewriters in mail and chat will cut it. Save the prototype as a diagram and use --diagram --pointer, or hand over --json instead.` + (shrink.dropDocs ? "" : " --no-docs drops the COMMENT clauses too, if a structural picture is enough.")
    );
  } else if (link.length > URL_CAUTION_LENGTH) {
    warn(
      `${link.length.toLocaleString()} characters \u2014 past ${URL_CAUTION_LENGTH.toLocaleString()}, some mail clients and chat apps wrap or truncate. It works pasted whole.`
    );
  }
  if (isOverriddenBase(base.url)) {
    warn(
      `this link does NOT open the Prod app \u2014 base is ${base.url}, from ${base.from}. Remove the override for a Prod link before sending this to anyone.`
    );
  }
  if (args2.quiet) {
    process.stdout.write(`${link.url}
`);
    if (warnings.length) process.stderr.write(warnings.map((w) => `! ${w}
`).join(""));
    return;
  }
  const report = [
    "",
    link.url,
    "",
    `format     ${link.format} \xB7 ${link.length.toLocaleString()} chars${link.format === "packed" ? ` (readable would be ${link.readableLength.toLocaleString()})` : ""}${link.shrunk ? ` \xB7 minified from ${link.unshrunkLength.toLocaleString()}` : ""}`,
    `base       ${base.url}  [${base.from}]`,
    `verified   decodes back to the requested view${link.shrunk || minifiedTo ? " \u2014 minified DDL parses to the same map" : ""}`,
    ...describe(state, parse, sentDdlLength(state, link, minifiedTo, shrink))
  ];
  process.stdout.write(`${report.join("\n")}
`);
  if (warnings.length) {
    process.stdout.write(`
${warnings.map((w) => `!  ${w}`).join("\n")}
`);
  }
}
function sentDdlLength(state, link, minifiedTo, shrink) {
  if (minifiedTo) return minifiedTo.to;
  if (link.shrunk && state.prototype?.sql) {
    return minifyDdl(state.prototype.sql, { docs: !shrink.dropDocs }).length;
  }
  return null;
}
function readableUrl(base, fields) {
  const params = new URLSearchParams(fieldsToParams(fields));
  return `${base}${base.includes("?") ? "&" : "?"}${params.toString()}`;
}
function paramsOf(url) {
  const params = {};
  for (const [key, value] of new URL(url).searchParams) params[key] = value;
  return params;
}
function samePrototype(wanted, got, dropDocs) {
  const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  if (!wanted || !got) return same(wanted, got);
  if (wanted.sql === got.sql) return true;
  const left = parseSqlDdl(wanted.sql).map;
  const right = parseSqlDdl(got.sql).map;
  if (!dropDocs) return same(left, right);
  return same(structureOnly(left), structureOnly(right));
}
function structureOnly(map) {
  return {
    ...map,
    entities: map.entities.map((entity) => ({
      ...entity,
      summary: null,
      columns: entity.columns.map((column) => ({ ...column, comment: null }))
    })),
    // The overview counts undocumented columns, so it is SUPPOSED to change.
    overview: null
  };
}
function sameView(wanted, got, options) {
  const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  if (!same(wanted.source, got.source)) return false;
  if (!same(wanted.diagramId, got.diagramId)) return false;
  if (options.pointerOnly) return true;
  if (!samePrototype(wanted.prototype, got.prototype, options.dropDocs)) return false;
  if (!same(wanted.bridge, got.bridge)) return false;
  if (options.selection && !same(wanted.selection, got.selection)) return false;
  if (options.positions) {
    const round = (p) => p && Object.fromEntries(
      Object.entries(p).map(([k, v]) => [k, { x: Math.round(v.x), y: Math.round(v.y) }])
    );
    if (!same(round(wanted.positions), round(got.positions))) return false;
  }
  return true;
}
async function decode(input) {
  const text = input.startsWith("@") ? readFileSync(path.resolve(process.cwd(), input.slice(1)), "utf8") : input;
  const fields = await readPastedState(text);
  if (!fields) fail("not a share link, state JSON document, or erd= value");
  const state = fromFields(fields);
  if (!state) fail("the link decoded, but carries no view");
  const shown = { ...fields };
  if (!args.full && shown.sql && shown.sql.length > 400) {
    const head = shown.sql.split("\n").slice(0, 3).join("\n");
    const hidden = shown.sql.split("\n").length - 3;
    shown.sql = `${head}
\u2026 ${hidden} more lines \u2014 pass --full for all of it`;
  }
  const parse = state.prototype?.sql.trim() ? parseSqlDdl(state.prototype.sql) : null;
  const lines = ["", ...describe(state, parse), "", "fields", fieldsToJson(shown)];
  process.stdout.write(`${lines.join("\n")}
`);
}
var HELP = `
share-link \u2014 build ERD Visualizer share links outside the app

  node scripts/share-link.mjs [options]

SOURCE (one, or --diagram on its own)
  --sql <file>              prototype DDL from a .sql file
  --sql-text <ddl>          prototype DDL inline
  --db <name>               Snowflake database
  --schema <name>           Snowflake schema
  --dataverse               the Dataverse source (whole environment)
  --table <logicalName>     one Dataverse table, plus its related tables
                            (implies --dataverse)
  --diagram <id>            a saved diagram; alone, it resolves its own source
  --pointer                 diagram id ONLY \u2014 recipient loads the saved state

DATAVERSE BRIDGE (a prototype or a Snowflake schema)
  --bridge a,b              Dataverse logical names to pull alongside
  --drop id1,id2            suggested cross-platform edges to leave off

VIEW
  --audit | --no-audit      show the audit columns
  --lineage | --no-lineage  draw lineage edges
  --rail <view>             details | prototype | bridge | closed
  --select ENTITY[::COLUMN] what to highlight
  --pos "ENT:x,y;ENT:x,y"   hand-placed cards

LENGTH (prototype DDL only)
  by default the DDL is minified ONLY if the link would otherwise be too long
  to hand out; the map it draws is identical either way
  --minify                  minify always, however short the link
  --no-minify               never minify \u2014 keep the comments, accept the length
  --no-docs                 also drop COMMENT '\u2026' clauses (LOSSY: the cards
                            lose their descriptions). Implies --minify

OUTPUT
  --base <url>              override where links point. Links go to the Prod
                            app by default; this, $ERD_VISUALIZER_URL and
                            share-link.config.json are the only ways to change
                            that, and each one warns that the link is not Prod
  --format auto|readable|packed     default auto
  --json                    print the state JSON instead of a URL
  --quiet                   the URL alone, for piping
  --decode <url|json|blob|@file>    read a link back and explain it
  --full                    with --decode, print the DDL in full

Contract: docs/SHARE_LINKS.md
`;
var args = parseArgs(process.argv.slice(2));
if (args.help || args.h || process.argv.length === 2) {
  process.stdout.write(HELP);
} else if (args.version) {
  const base = resolveBase(void 0);
  process.stdout.write(
    [
      `share-link      field-set v${SHARE_VERSION}`,
      `build           ${BUILD ? `bundled ${BUILD.builtAt}` : "running from source"}`,
      `repo            ${REPO_ROOT}${existsSync(REPO_ROOT) ? "" : "  (not found)"}`,
      `base URL        ${normalizeBase(base.url)}  [${base.from}]`,
      `config          ${existsSync(CONFIG_FILE) ? CONFIG_FILE : `${CONFIG_FILE} (not set)`}`,
      ""
    ].join("\n")
  );
} else if (args["set-base"]) {
  setBase(args["set-base"]);
} else if (args.decode) {
  await decode(args.decode);
} else {
  await generate(args);
}
