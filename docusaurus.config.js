// @ts-check

const aastroCode = {
    plain: {color: '#171f2c', backgroundColor: '#f2f4f6'},
    styles: [
        {types: ['comment', 'prolog', 'doctype', 'cdata'], style: {color: '#455367', fontStyle: 'italic'}},
        {types: ['keyword', 'tag', 'operator', 'function'], style: {color: '#164bba'}},
        {types: ['string', 'attr-value', 'char'], style: {color: '#166356'}},
        {types: ['number', 'boolean', 'constant'], style: {color: '#943d25'}},
        {types: ['variable', 'property', 'key', 'atrule', 'class-name'], style: {color: '#164bba'}},
    ],
};

const aastroCodeDark = {
    plain: {color: '#f3f6fc', backgroundColor: '#202836'},
    styles: [
        {types: ['comment', 'prolog', 'doctype', 'cdata'], style: {color: '#bdcbdf', fontStyle: 'italic'}},
        {types: ['keyword', 'tag', 'operator', 'function'], style: {color: '#a6c5ff'}},
        {types: ['string', 'attr-value', 'char'], style: {color: '#a5e5ce'}},
        {types: ['number', 'boolean', 'constant'], style: {color: '#ffc0a5'}},
        {types: ['variable', 'property', 'key', 'atrule', 'class-name'], style: {color: '#a6c5ff'}},
    ],
};

/** @type {import('@docusaurus/types').Config} */
const config = {
    title: 'Aastro Documentation',
    favicon: 'img/aastro-favicon.svg',
    future: {
        v4: true,
    },

    url: 'https://your-docusaurus-site.example.com',
    baseUrl: '/aastro-docs',

    organizationName: 'capricont',
    projectName: 'aastro-docs',
    trailingSlash: false,

    onBrokenLinks: 'throw',

    i18n: {
        defaultLocale: 'en',
        locales: ['en'],
    },

    presets: [
        [
            'classic',
            /** @type {import('@docusaurus/preset-classic').Options} */
            ({
                docs: {
                    sidebarPath: './sidebars.js',
                },
                blog: false,
                theme: {
                    customCss: './src/css/custom.css',
                },
            }),
        ],
    ],

    themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
        ({
            colorMode: {respectPrefersColorScheme: true},
            navbar: {
                title: 'Aastro',
                logo: {
                    alt: 'Aastro',
                    src: 'img/aastro.svg',
                    srcDark: 'img/aastro-dark.svg',
                },
                items: [
                    {
                        type: 'docSidebar',
                        label: 'Documentation',
                        sidebarId: 'docsSidebar',
                        position: 'left',
                    },
                    {
                        href: 'https://github.com/capricont/aastro/discussions',
                        label: 'Help',
                        position: 'left',
                    },
                    {
                        href: 'https://github.com/capricont/aastro/releases',
                        label: 'v0.13.0',
                        position: 'right',
                    },
                    {
                        href: 'https://github.com/capricont/aastro',
                        label: 'GitHub',
                        position: 'right',
                    },
                ],
            },
            footer: {
                style: 'dark',
                logo: {
                    alt: 'Aastro',
                    src: 'img/aastro-dark.svg',
                    width: 56,
                    height: 56,
                    href: 'https://github.com/capricont/aastro',
                },
                links: [
                    {
                        title: 'Docs',
                        items: [
                            {label: 'Introduction',   to: '/docs/intro'},
                            {label: 'Getting Started', to: '/docs/getting-started'},
                            {label: 'Configuration',  to: '/docs/configuration'},
                            {label: 'Metrics',        to: '/docs/metrics'},
                        ],
                    },
                    {
                        title: 'Community',
                        items: [
                            {
                                label: 'GitHub Discussions',
                                href: 'https://github.com/capricont/aastro/discussions',
                            },
                            {
                                label: 'GitHub Issues',
                                href: 'https://github.com/capricont/aastro/issues',
                            },
                            {
                                label: 'Contact',
                                href: 'mailto:alexanderpikeev@gmail.com',
                            },
                        ],
                    },
                    {
                        title: 'More',
                        items: [
                            {
                                label: 'GitHub',
                                href: 'https://github.com/capricont/aastro',
                            },
                            {
                                label: 'Releases',
                                href: 'https://github.com/capricont/aastro/releases',
                            },
                            {
                                label: 'pkg.go.dev',
                                href: 'https://pkg.go.dev/github.com/capricont/aastro',
                            },
                            {
                                label: 'Docker Hub',
                                href: 'https://hub.docker.com/r/capricont/aastro',
                            },
                        ],
                    },
                ],
                copyright: `Copyright © ${new Date().getFullYear()} Alexander Pikeev.<br/>Built with Docusaurus.`,
            },
            prism: {
                theme: aastroCode,
                darkTheme: aastroCodeDark,
                additionalLanguages: ['bash'],
            },
        }),
    plugins: [
        [
            '@easyops-cn/docusaurus-search-local',
            {
                hashed: true,
                language: 'en',
                highlightSearchTermsOnTargetPage: true,
                explicitSearchResultPath: true,
            },
        ],
    ],
};

export default config;
