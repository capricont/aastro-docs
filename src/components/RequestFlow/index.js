import {useState} from 'react';
import clsx from 'clsx';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

const flowScenarios = [
    {
        id: 'full',
        title: 'Success',
        status: '200 OK',
        result: 'Merged JSON',
        profileOnline: true,
        ordersOnline: true,
        description: 'Both upstreams return data. The gateway merges their JSON responses.',
    },
    {
        id: 'partial',
        title: 'Partial success',
        status: '200 OK',
        result: 'Result-Partial: ?1',
        profileOnline: true,
        ordersOnline: false,
        description: 'Orders is offline. With best_effort enabled, the gateway returns profile data with Result-Partial set to ?1.',
    },
    {
        id: 'error',
        title: 'Failure',
        status: '502 Bad Gateway',
        result: 'Problem Details',
        profileOnline: false,
        ordersOnline: false,
        description: 'Both upstreams are offline. The gateway returns a Problem Details response.',
    },
];

function UpstreamNode({name, online, y}) {
    return (
        <g className={online ? undefined : styles.offlineNode}>
            <rect className={styles.node} x="280" y={y} width="155" height="36" rx="8"/>
            <text className={styles.upstreamName} x="297" y={y + 18}>{name}</text>
            <text className={styles.upstreamStatus} x="419" y={y + 18}>{online ? '200' : 'Offline'}</text>
        </g>
    );
}

// Animated packets repeat on the existing SVG paths; the underlying diagram stays readable.
function Packet({d, delay, tone = 'request'}) {
    return <path className={styles.packet} d={d} pathLength="100"
                 data-tone={tone} style={{'--packet-delay': `${delay}s`}}/>;
}

function FlowPackets({profileOnline, ordersOnline, outcome}) {
    const resultTone = outcome === 'error' ? 'failure' : outcome === 'partial' ? 'partial' : 'response';
    return (
        <g className={styles.packetLayer} aria-hidden="true">
            <Packet d="M92 54H128" delay={0}/>
            <Packet d="M200 61H228C251 61 247 27 275 27" delay={1}/>
            <Packet d="M200 61H228C251 61 247 83 275 83" delay={1}/>
            {profileOnline
                ? <Packet d="M435 27H450Q466 27 466 43V83" delay={2.25} tone="response"/>
                : <rect className={styles.timeoutPulse} x="280" y="9" width="155" height="36" rx="8"/>}
            {ordersOnline
                ? <Packet d="M435 83H466" delay={2.25} tone="response"/>
                : <rect className={styles.timeoutPulse} x="280" y="65" width="155" height="36" rx="8"/>}
            {(profileOnline || ordersOnline) &&
                <Packet d="M466 83V105Q466 121 450 121H180Q164 121 164 105V92" delay={3.3} tone="response"/>}
            <Packet d="M128 73H92" delay={4.5} tone={resultTone}/>
        </g>
    );
}

function FlowScenario({scenario, logo}) {
    const {id, title, status, result, profileOnline, ordersOnline, description} = scenario;
    const outboundMarker = `${id}-request-arrow`;
    const inboundMarker = `${id}-response-arrow`;

    return (
        <section
            className={styles.scenario}
            aria-labelledby={`${id}-flow-title`}
            data-outcome={id}>
            <div className={styles.scenarioHeader}>
                <h2 id={`${id}-flow-title`}>{title}</h2>
                <code className={styles.flowStatus}>{status}</code>
            </div>
            <svg className={styles.diagram} viewBox="0 0 480 129" role="img" aria-label={description}>
                <defs>
                    <clipPath id={`${id}-logo-clip`}><rect x="142" y="39" width="44" height="44" rx="7"/></clipPath>
                    <marker
                        id={outboundMarker}
                        viewBox="0 0 8 8"
                        refX="7"
                        refY="4"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto">
                        <path className={styles.requestArrow} d="M1 1 7 4 1 7"/>
                    </marker>
                    <marker
                        id={inboundMarker}
                        viewBox="0 0 8 8"
                        refX="7"
                        refY="4"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto">
                        <path className={styles.responseArrow} d="M1 1 7 4 1 7"/>
                    </marker>
                </defs>
                <g className={styles.returnRoute}>
                    <path className={profileOnline ? undefined : styles.failedReturn} d="M435 27H450Q466 27 466 43V83"/>
                    <path className={ordersOnline ? undefined : styles.failedReturn} d="M435 83H466"/>
                    <path d="M466 83V105Q466 121 450 121H180Q164 121 164 105V92" markerEnd={`url(#${inboundMarker})`}/>
                    <path d="M128 73H92" markerEnd={`url(#${inboundMarker})`}/>
                </g>
                <g className={styles.route}>
                    <path d="M92 54H128" markerEnd={`url(#${outboundMarker})`}/>
                    <path d="M200 61H228"/>
                    <path d="M228 61C251 61 247 27 275 27" markerEnd={`url(#${outboundMarker})`}/>
                    <path d="M228 61C251 61 247 83 275 83" markerEnd={`url(#${outboundMarker})`}/>
                </g>
                <circle className={styles.endpoint} cx="228" cy="61" r="3.5"/>
                <circle className={styles.endpoint} cx="466" cy="83" r="3"/>
                <rect className={styles.node} x="12" y="41" width="80" height="40" rx="9"/>
                <text x="52" y="61">Client</text>
                <rect className={styles.gateway} x="128" y="30" width="72" height="62" rx="14"/>
                <image href={logo} x="142" y="39" width="44" height="44" clipPath={`url(#${id}-logo-clip)`}/>
                <UpstreamNode name="Profile" online={profileOnline} y={9}/>
                <UpstreamNode name="Orders" online={ordersOnline} y={65}/>
                <FlowPackets profileOnline={profileOnline} ordersOnline={ordersOnline} outcome={id}/>
            </svg>
            <p className={styles.scenarioResult}>{result}</p>
        </section>
    );
}

export default function RequestFlow({className}) {
    const logo = useBaseUrl('/img/aastro-micro.png');
    const [paused, setPaused] = useState(false);

    return (
        <figure className={clsx(styles.flow, className)} data-paused={paused}>
            <figcaption className={styles.flowCaption}>
                <span>Request flow</span>
                <div className={styles.flowCaptionActions}>
                    <code>GET /api/customer</code>
                    <button className={styles.flowPlayback} type="button"
                            onClick={() => setPaused(value => !value)}
                            aria-label={paused ? 'Resume request flow animation' : 'Pause request flow animation'}>
                        {paused ? '▶' : 'Ⅱ'}
                    </button>
                </div>
            </figcaption>
            {flowScenarios.map(scenario => (
                <FlowScenario
                    key={scenario.id}
                    scenario={scenario}
                    logo={logo}
                />
            ))}
            <div className={styles.flowLegend}>
                <span className={styles.requestKey}>Request</span>
                <span className={styles.responseKey}>Response</span>
                <span className={styles.failedKey}>Unavailable</span>
            </div>
        </figure>
    );
}
