import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

test("Native containers do not render bare text, including explicit spaces", () => {
  const errors = [];
  for (const file of readdirSync("src", { recursive: true }).filter((f) =>
    f.endsWith(".tsx"),
  )) {
    const source = ts.createSourceFile(
      file,
      readFileSync(join("src", file), "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
    function visit(node) {
      if (ts.isJsxElement(node) || ts.isJsxFragment(node)) {
        const tag = node.openingElement?.tagName.getText();
        if (!["Label", "Text", "NativeTabs.Trigger.Label"].includes(tag)) {
          for (const child of node.children) {
            // JSX drops indentation on blank lines, but preserves an inline space.
            const raw =
              ts.isJsxText(child) &&
              (/\S/.test(child.text) || !child.text.includes("\n"));
            const expr = ts.isJsxExpression(child) && child.expression;
            if (
              raw ||
              (expr &&
                (ts.isStringLiteralLike(expr) || ts.isNumericLiteral(expr)))
            ) {
              const { line } = source.getLineAndCharacterOfPosition(
                child.getStart(),
              );
              errors.push(file + ":" + (line + 1) + " " + child.getText());
            }
          }
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  assert.deepEqual(errors, []);
});
