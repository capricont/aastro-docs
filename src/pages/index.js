import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import IconExternalLink from '@theme/Icon/ExternalLink';
import HomepageFeatures from '@site/src/components/HomepageFeatures';
import RequestFlow from '@site/src/components/RequestFlow';
import styles from './index.module.css';

export default function Home() {
    return (
        <Layout title="API gateway for services that work together"
                description="Route requests in YAML, call multiple upstreams in parallel, and aggregate their responses with Aastro.">
            <main>
                <section className={styles.hero} aria-labelledby="landing-title">
                    <div className={styles.heroInner}>
                        <header className={styles.intro}>
                            <p className={styles.product}>Open-source API gateway</p>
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
