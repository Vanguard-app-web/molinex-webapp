import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readText = relativePath => fs.readFileSync(path.join(repositoryRoot, relativePath), "utf8");

const readEnvironment = relativePath => Object.fromEntries(
    readText(relativePath)
        .split(/\r?\n/u)
        .map(line => line.trim())
        .filter(line => line && !line.startsWith("#"))
        .map(line => {
            const separator = line.indexOf("=");
            const key = line.slice(0, separator);
            const value = line.slice(separator + 1).replace(/^"|"$/gu, "");
            return [key, value];
        }),
);

test("development runtime targets the local C# API", () => {
    const development = readEnvironment(".env.development");
    const example = readEnvironment(".env.example");

    assert.equal(development.VITE_API_BASE_URL, "http://localhost:5080/api/v1");
    assert.equal(example.VITE_API_BASE_URL, development.VITE_API_BASE_URL);
});

test("production runtime targets the deployed C# API", () => {
    const production = readEnvironment(".env.production");

    assert.equal(
        production.VITE_API_BASE_URL,
        "https://molinex-backend-appweb-vanguard-bkeyccezegcbc4ga.canadacentral-01.azurewebsites.net/api/v1",
    );
});

test("the frontend no longer ships or starts the JSON Server mock", () => {
    const packageJson = JSON.parse(readText("package.json"));

    assert.equal(packageJson.scripts.api, undefined);
    assert.equal(packageJson.devDependencies["json-server"], undefined);
    assert.equal(packageJson.dependencies["json-server"], undefined);
    for (const mockFile of ["server/db.json", "server/routes.json", "server/start.sh"]) {
        assert.equal(fs.existsSync(path.join(repositoryRoot, mockFile)), false, mockFile);
    }
});
