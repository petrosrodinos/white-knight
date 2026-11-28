import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Backdrop, Button, IconCheck, IconPlay, Panel, toast } from '@/ui';
import { Paths } from '@/routes/paths';
import { useSessionStore } from '@/stores/session-store';
import { useInstallApp, type InstallPlatform } from '@/hooks/use-install-app';
import { INSTALL_BENEFITS, INSTALL_STEPS } from '@/config/constants/dropdowns/install/install-steps.options';

function Steps({ platform }: { platform: InstallPlatform }) {
  return (
    <ol className="flex flex-col gap-3">
      {INSTALL_STEPS[platform].map((s, i) => (
        <li key={s} className="flex gap-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-full border border-bronze-500/70 font-heading text-sm font-bold text-accent-strong">{i + 1}</span>
          <span className="pt-0.5 text-fg-muted">{s}</span>
        </li>
      ))}
    </ol>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="wk-engraved text-lg text-accent-strong">{title}</h2>
      {children}
    </section>
  );
}

/** Public page: install White Knight as an app (one-tap on Chromium, Share → Add to Home Screen on iPhone/iPad). */
export default function InstallPage() {
  const navigate = useNavigate();
  const signedIn = useSessionStore((s) => s.status === 'authenticated');
  const { installed, canPromptInstall, platform, promptInstall } = useInstallApp();
  const [busy, setBusy] = useState(false);
  const isIos = platform === 'ios-safari' || platform === 'ios-other';

  const onInstall = async () => {
    setBusy(true);
    const ok = await promptInstall();
    setBusy(false);
    if (ok) toast.success('White Knight is installing', { description: 'Find it on your home screen or app list.' });
  };

  return (
    <Backdrop src="/assets/images/ui/menu.webp" fallback="night" dim={0.55}>
      <main id="main" className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-4 py-8 sm:py-12">
        <header className="text-center">
          <h1 className="wk-gilded text-4xl font-black leading-none md:text-5xl">Get the app</h1>
          <p className="mt-2 text-lg text-fg-muted">Install White Knight for full-screen play, no browser bars.</p>
        </header>

        <Panel metal="bronze" padding="lg" className="flex animate-rise-in flex-col gap-6">
          {installed ? (
            <div className="flex flex-col items-center gap-2 text-center">
              <IconCheck size={36} className="text-accent" />
              <p className="font-heading text-xl font-bold text-parchment-50">White Knight is installed</p>
              <p className="text-fg-muted">You are playing the installed app. Nothing more to do.</p>
            </div>
          ) : (
            <>
              {canPromptInstall && (
                <Button variant="primary" size="lg" block loading={busy} onClick={() => void onInstall()}>
                  Install White Knight
                </Button>
              )}

              {isIos && (
                <Section title={platform === 'ios-safari' ? 'On iPhone / iPad (Safari)' : 'On iPhone / iPad'}>
                  {platform === 'ios-other' && (
                    <p className="rounded border border-bronze-500/40 bg-bronze-700/15 p-3 text-[0.98rem] text-fg-muted">
                      You are not in Safari. Installing is most reliable from Safari — open this page there, or follow the steps below if your browser has a Share menu with “Add to Home Screen”.
                    </p>
                  )}
                  <Steps platform={platform} />
                </Section>
              )}

              {platform === 'android' && !canPromptInstall && (
                <Section title="On Android (Chrome)">
                  <Steps platform="android" />
                </Section>
              )}

              {platform === 'desktop' && !canPromptInstall && (
                <Section title="On desktop (Chrome / Edge)">
                  <Steps platform="desktop" />
                </Section>
              )}
            </>
          )}

          <Section title="Why install?">
            <ul className="flex flex-col gap-2">
              {INSTALL_BENEFITS.map((b) => (
                <li key={b} className="flex gap-2 text-fg-muted">
                  <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rotate-45 bg-accent" />
                  {b}
                </li>
              ))}
            </ul>
          </Section>
        </Panel>

        <div className="flex justify-center">
          <Button leadingIcon={<IconPlay size={18} />} onClick={() => navigate(signedIn ? Paths.menu : Paths.title)}>
            {signedIn ? 'Back to the menu' : 'Back to the title'}
          </Button>
        </div>
      </main>
    </Backdrop>
  );
}
