import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readText = relativePath => fs.readFileSync(path.join(repositoryRoot, relativePath), "utf8");

const routerSource = readText("src/router.js");
const layoutSource = readText("src/shared/presentation/components/layout.vue");

test("monitoring and report views are registered with their backend permissions", () => {
    assert.match(
        routerSource,
        /path:\s*["']\/operational["'][\s\S]*?permission:\s*Permission\.VIEW_OPERATIONAL_INFORMATION/u,
    );
    assert.match(
        routerSource,
        /path:\s*["']\/reports["'][\s\S]*?permission:\s*Permission\.VIEW_REPORTS/u,
    );
});

test("the authenticated navigation filters every operational group by role and plan", () => {
    assert.match(layoutSource, /if\s*\(!subscription\.loaded\)\s*return\s*\[\]/u);
    assert.match(layoutSource, /featureForPath\(group\.items\[0\]\.to\)/u);
    assert.match(
        layoutSource,
        /iam\.hasPermission\(group\.permission\)\s*&&\s*subscription\.allows\(feature\)/u,
    );
    assert.match(layoutSource, /to:\s*["']\/operational["']/u);
    assert.match(layoutSource, /to:\s*["']\/reports["']/u);
});

for (const locale of ["en", "es"]) {
    test(`${locale} translates the integrated navigation entries`, () => {
        const messages = JSON.parse(readText(`src/locales/${locale}.json`));

        assert.ok(messages.navigation.groups.intelligence);
        assert.ok(messages.navigation.groups.analytics);
        assert.ok(messages.navigation.items.operational);
        assert.ok(messages.navigation.items.reports);
        assert.ok(messages.operational.title);
        assert.ok(messages.reports.title);
    });
}
