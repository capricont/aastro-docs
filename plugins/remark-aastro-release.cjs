'use strict';

const tokens = {
    '@@AASTRO_VERSION@@': 'version',
    '@@AASTRO_GO_VERSION@@': 'goVersion',
};

const tokenPattern = /@@AASTRO_[A-Z0-9_]+@@/g;

function validateRelease(release) {
    if (!release || typeof release.version !== 'string' ||
        !/^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/.test(release.version)) {
        throw new Error('release.json: version must be a Docker-compatible SemVer without the leading v');
    }
    if (typeof release.goVersion !== 'string' || !/^\d+\.\d+\.\d+$/.test(release.goVersion)) {
        throw new Error('release.json: goVersion must be the exact Go toolchain version (major.minor.patch)');
    }
}

function remarkAastroRelease(release) {
    validateRelease(release);
    return function transform(tree) {
        function replace(node) {
            if (['text', 'inlineCode', 'code'].includes(node.type) && typeof node.value === 'string') {
                node.value = node.value.replace(tokenPattern, token => {
                    const key = tokens[token];
                    if (!key) throw new Error(`Unknown Aastro release token: ${token}`);
                    return release[key];
                });
            }
            if (Array.isArray(node.children)) node.children.forEach(replace);
        }
        replace(tree);
    };
}

module.exports = remarkAastroRelease;
module.exports.validateRelease = validateRelease;
