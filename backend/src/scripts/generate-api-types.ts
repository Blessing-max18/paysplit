/**
 * Expands src/api-contract.ts into plain TypeScript for the web app.
 *
 * The contract types are written as `ReturnType<Service['method']>`, which the
 * frontend cannot resolve — it has no access to the backend's source. This walks
 * each one with the TypeScript type checker and prints it structurally, applying
 * the transformations JSON performs on the way out:
 *
 *   bigint -> number   kobo is serialised as a number (lib/bigint-json.ts)
 *   Date   -> string   ISO, via JSON.stringify
 *
 * Run it with `npm run generate:types` after changing anything a route returns.
 */
import * as ts from 'typescript';
import * as path from 'path';
import * as fs from 'fs';

const CONTRACT = path.resolve(__dirname, '../api-contract.ts');
const OUTPUT = path.resolve(__dirname, '../../../frontend/src/types/generated-api.ts');
const MAX_DEPTH = 12;

function fail(message: string): never {
  console.error(`generate-api-types: ${message}`);
  process.exit(1);
}

function print(type: ts.Type, checker: ts.TypeChecker, depth: number, seen: Set<ts.Type>): string {
  if (depth > MAX_DEPTH) return 'unknown';

  const flags = type.flags;
  if (flags & ts.TypeFlags.BigIntLike) return 'number'; // serialised as a number
  if (flags & ts.TypeFlags.StringLiteral) return JSON.stringify((type as ts.StringLiteralType).value);
  if (flags & ts.TypeFlags.NumberLiteral) return String((type as ts.NumberLiteralType).value);
  if (flags & ts.TypeFlags.BooleanLiteral) return checker.typeToString(type);
  if (flags & ts.TypeFlags.String) return 'string';
  if (flags & ts.TypeFlags.Number) return 'number';
  if (flags & ts.TypeFlags.Boolean) return 'boolean';
  if (flags & ts.TypeFlags.Null) return 'null';
  if (flags & ts.TypeFlags.Undefined) return 'undefined';
  if (flags & ts.TypeFlags.Never) return 'never';
  if (flags & ts.TypeFlags.Any || flags & ts.TypeFlags.Unknown) return 'unknown';

  if (type.isUnion()) {
    const parts = type.types.map((t) => print(t, checker, depth, seen));
    // `boolean` arrives as true | false; put it back together.
    const unique = [...new Set(parts)];
    if (unique.includes('true') && unique.includes('false')) {
      return [...unique.filter((p) => p !== 'true' && p !== 'false'), 'boolean'].join(' | ');
    }
    return unique.join(' | ');
  }

  const symbolName = type.getSymbol()?.getName();
  if (symbolName === 'Date') return 'string'; // ISO string once serialised

  if (checker.isArrayType(type)) {
    const [element] = checker.getTypeArguments(type as ts.TypeReference);
    const inner = element ? print(element, checker, depth + 1, seen) : 'unknown';
    return /[ |]/.test(inner) ? `(${inner})[]` : `${inner}[]`;
  }

  // Intersections (Prisma's `row & { extra }`) resolve to a single set of
  // properties, so print them as one object rather than letting them fall
  // through to typeToString, which abbreviates them as "... 14 more ...".
  if (flags & ts.TypeFlags.Object || type.isIntersection()) {
    if (seen.has(type)) return 'unknown'; // self-referential; stop rather than loop
    seen.add(type);

    const members = type.getProperties().map((prop) => {
      // getTypeOfSymbol resolves properties that have no declaration node of
      // their own, which is the case for Prisma's computed payload types —
      // getDeclaredTypeOfSymbol hands back `any` for those.
      const declaration = prop.valueDeclaration ?? prop.declarations?.[0];
      const propType = declaration
        ? checker.getTypeOfSymbolAtLocation(prop, declaration)
        : checker.getTypeOfSymbol(prop);
      const optional = (prop.flags & ts.SymbolFlags.Optional) !== 0;
      return `  ${prop.getName()}${optional ? '?' : ''}: ${print(propType, checker, depth + 1, seen)};`;
    });

    seen.delete(type);
    if (members.length === 0) return 'Record<string, never>';
    return `{\n${members.join('\n')}\n}`;
  }

  // Last resort. NoTruncation matters: the default abbreviates large types to
  // "... 14 more ...", which is not valid TypeScript.
  return checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation);
}

function main() {
  if (!fs.existsSync(CONTRACT)) fail(`cannot find ${CONTRACT}`);

  const configPath = ts.findConfigFile(path.dirname(CONTRACT), ts.sys.fileExists, 'tsconfig.json');
  if (!configPath) fail('cannot find tsconfig.json');

  const config = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (d) => fail(ts.flattenDiagnosticMessageText(d.messageText, ' ')),
  });
  if (!config) fail('could not read tsconfig.json');

  const program = ts.createProgram([CONTRACT], { ...config.options, noEmit: true });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(CONTRACT);
  if (!source) fail('could not load the contract file');

  // A contract that does not compile would silently produce `any` everywhere.
  const errors = ts.getPreEmitDiagnostics(program, source).filter((d) => d.category === ts.DiagnosticCategory.Error);
  if (errors.length > 0) {
    for (const e of errors) {
      console.error(`  ${ts.flattenDiagnosticMessageText(e.messageText, ' ')}`);
    }
    fail('the API contract does not typecheck; fix it before generating');
  }

  const blocks: string[] = [];
  ts.forEachChild(source, (node) => {
    if (!ts.isTypeAliasDeclaration(node)) return;
    const isExported = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (!isExported) return;

    const name = node.name.text;
    const type = checker.getTypeAtLocation(node.name);
    const printed = print(type, checker, 0, new Set());
    blocks.push(`export interface ${name} ${printed}`);
  });

  if (blocks.length === 0) fail('no exported types found in the contract');

  const banner = `/**
 * GENERATED FILE — DO NOT EDIT BY HAND.
 *
 * Produced from backend/src/api-contract.ts by \`npm run generate:types\` in the
 * backend. Each type is derived from the function that builds the response, so
 * editing this file only hides drift rather than fixing it; change the backend
 * and regenerate.
 *
 * bigint is serialised as a number, and Date as an ISO string.
 */

`;

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, banner + blocks.join('\n\n') + '\n', 'utf8');
  console.log(`Wrote ${blocks.length} types to ${OUTPUT}`);
}

main();
