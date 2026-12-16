import {translate} from '@docusaurus/Translate';

export default function IconExternalLink({width = 15, height = 15}) {
    return (
        <svg
            className="aastro-external-link"
            width={width}
            height={height}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
            role="img"
            aria-label={translate({
                id: 'theme.IconExternalLink.ariaLabel',
                message: '(opens in new tab)',
                description: 'The ARIA label for the external link icon',
            })}>
            <path d="M7.2 3.6H4.4A1.8 1.8 0 0 0 2.6 5.4v6.2a1.8 1.8 0 0 0 1.8 1.8h6.2a1.8 1.8 0 0 0 1.8-1.8V8.8"/>
            <path d="M7 9l6.4-6.4M9.5 2.6h3.9v3.9"/>
        </svg>
    );
}
