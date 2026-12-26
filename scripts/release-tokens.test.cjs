'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const remarkAastroRelease = require('../plugins/remark-aastro-release.cjs');
const release = {version: '0.99.1', goVersion: '1.99.2'};

test('substitutes explicit tokens in prose, inline code and fenced code only', () => {
    const tree = {type: 'root', children: [
        {type: 'paragraph', children: [
            {type: 'text', value: 'Starting in Aastro 0.14.0; current v@@AASTRO_VERSION@@.'},
            {type: 'inlineCode', value: 'go@@AASTRO_GO_VERSION@@'},
        ]},
        {type: 'code', lang: 'bash', value: 'docker pull capricont/aastro:@@AASTRO_VERSION@@'},
        {type: 'code', lang: 'text', value: 'aastro/v0.15.0 at 2026-12-26T12:20:00Z'},
    ]};
    remarkAastroRelease(release)(tree);
    assert.equal(tree.children[0].children[0].value, 'Starting in Aastro 0.14.0; current v0.99.1.');
    assert.equal(tree.children[0].children[1].value, 'go1.99.2');
    assert.equal(tree.children[1].value, 'docker pull capricont/aastro:0.99.1');
    assert.equal(tree.children[2].value, 'aastro/v0.15.0 at 2026-12-26T12:20:00Z');
});

test('rejects unknown tokens and invalid release metadata', () => {
    assert.throws(() => remarkAastroRelease(release)({type: 'text', value: '@@AASTRO_UNKNOWN@@'}), /Unknown/);
    assert.throws(() => remarkAastroRelease({...release, version: 'v0.99.1'}), /version/);
    assert.throws(() => remarkAastroRelease({...release, goVersion: '1.99'}), /goVersion/);
});
