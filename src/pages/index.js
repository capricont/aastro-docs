import {useEffect, useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import IconExternalLink from '@theme/Icon/ExternalLink';
import HomepageFeatures from '@site/src/components/HomepageFeatures';
import RequestFlow from '@site/src/components/RequestFlow';
import styles from './index.module.css';

// Only one short-lived meteor at a time; no timers on hidden tabs or reduced-motion devices.
function MeteorField() {
    const [meteor, setMeteor] = useState(null);

    useEffect(() => {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let nextTimer;
        let hideTimer;
        let id = 0;
        const random = (min, max) => min + Math.random() * (max - min);

        function clear() {
            window.clearTimeout(nextTimer);
            window.clearTimeout(hideTimer);
        }

        function schedule(first = false) {
            if (document.hidden || reducedMotion.matches) return;
            nextTimer = window.setTimeout(() => {
                if (document.hidden || reducedMotion.matches) return;
                setMeteor({
                    id: ++id,
                    left: `${random(34, 91)}%`,
                    top: `${random(8, 19)}px`,
                    duration: `${random(1.6, 2.1)}s`,
                    distance: `${-random(180, 310)}px`,
                });
                hideTimer = window.setTimeout(() => setMeteor(null), 2200);
                schedule();
            }, first ? random(1200, 2800) : random(4500, 8000));
        }

        function restart() {
            clear();
            setMeteor(null);
            schedule(true);
        }

        restart();
        document.addEventListener('visibilitychange', restart);
        reducedMotion.addEventListener('change', restart);
        return () => {
            clear();
            document.removeEventListener('visibilitychange', restart);
            reducedMotion.removeEventListener('change', restart);
        };
    }, []);

    return (
        <div className={styles.meteorField} aria-hidden="true">
            {meteor && (
                <span key={meteor.id} className={styles.meteor} style={{
                    left: meteor.left, top: meteor.top,
                    '--meteor-duration': meteor.duration,
                    '--meteor-distance': meteor.distance,
                }}/>
            )}
        </div>
    );
}

// Coordinates are in the same proportional 100 x 100 space as the mascot image.
const mascotOrbit = [
    'M8.4 41.5',
    'C24 29.5 46.5 15.9 63.8 11.4',
    'C71.3 9.4 76.9 8.3 83 8.2',
    'C90.5 8.1 97.4 10.1 96.6 16.4',
    'C96 21.4 89.2 26.4 84.2 29.9',
    'C63 44.6 25.9 60.2 7.2 54.6',
    'C-2.6 53.1 .9 46.9 8.4 41.5 Z',
].join(' ');

function MascotOrbit() {
    return (
        <svg className={styles.orbitGlint} viewBox="0 0 100 100" aria-hidden="true">
            <defs>
                <radialGradient id="aastro-orbit-pulse">
                    <stop offset="0" stopColor="#f5f8ff" stopOpacity=".95"/>
                    <stop offset=".35" stopColor="#a6caff" stopOpacity=".75"/>
                    <stop offset="1" stopColor="#a6caff" stopOpacity="0"/>
                </radialGradient>
                {/* Only the visible segments of the existing orbit are illuminated. */}
                <mask id="aastro-orbit-visibility" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
                    <g fill="none" stroke="white" strokeWidth="6" strokeLinecap="round">
                        <path d="M63.8 11.4 C71.3 9.4 76.9 8.3 83 8.2"/>
                        <path d="M93 10.5 C97.1 12.5 96.9 14.3 96.6 16.4 C96 21.4 89.2 26.4 84.2 29.9"/>
                        <path d="M7.2 54.6 C-2.6 53.1 .9 46.9 8.4 41.5"/>
                    </g>
                </mask>
            </defs>
            <g mask="url(#aastro-orbit-visibility)">
                <g>
                    <circle r="4.3" fill="url(#aastro-orbit-pulse)"/>
                    <circle r="1.45" fill="#f5f8ff"/>
                    <animateMotion path={mascotOrbit} dur="10s" calcMode="paced" repeatCount="indefinite"/>
                </g>
            </g>
        </svg>
    );
}

export default function Home() {
    const mascot = useBaseUrl('/img/aastro-astronaut.png');
    return (
        <Layout title="API gateway for services that work together"
                description="Route requests in YAML, call multiple upstreams in parallel, and aggregate their responses with Aastro.">
            <main>
                <section className={styles.hero} aria-labelledby="landing-title">
                    <MeteorField/>
                    <div className={styles.heroInner}>
                        <header className={styles.intro}>
                            <div className={styles.identity}>
                                <div className={styles.mascotFrame}>
                                    <img className={styles.mascot} src={mascot} alt="Aastro Silverback Astronaut" width="152" height="152"/>
                                    <div className={styles.mascotEffects} aria-hidden="true">
                                        <span className={styles.sparkle}/>
                                        <span className={styles.sparkle}/>
                                        <span className={styles.sparkle}/>
                                        <MascotOrbit/>
                                    </div>
                                </div>
                                <p className={styles.product}>Open-source API gateway</p>
                            </div>
                            <Heading as="h1" id="landing-title" className={styles.title}>
                                One request.<br/>
                                <span>Many upstreams.</span>
                            </Heading>
                            <p className={styles.lead}>
                                Route in YAML, call services in parallel, and return a single response.
                                Aastro is an extensible gateway written in Go.
                            </p>
                            <div className={styles.actions}>
                                <Link
                                    className={styles.primary}
                                    href="https://hub.docker.com/r/capricont/aastro">
                                    Docker image <IconExternalLink/>
                                </Link>
                                <Link
                                    className={styles.secondary}
                                    href="https://github.com/capricont/aastro#try-fan-out-with-docker-compose">
                                    Compose demo <IconExternalLink/>
                                </Link>
                            </div>
                        </header>
                        <RequestFlow className={styles.flow}/>
                        <HomepageFeatures className={styles.docs}/>
                    </div>
                </section>
            </main>
        </Layout>
    );
}
