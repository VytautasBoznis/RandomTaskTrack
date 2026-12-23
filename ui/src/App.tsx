import { useCallback, useState } from 'react';
import { Ellipsis, LogOut } from 'lucide-react';
import { clearToken, getToken } from './api';
import Login from './components/Login';
import Register from './components/Register';
import { HUES, hueStyle } from './hues';
import { href, useRoute } from './routes';
import { SECTIONS, type Section } from './sections';
import { ConfirmHost } from './ui/confirm';
import { PageContext } from './ui/Page';
import Sheet from './ui/Sheet';

/** How many sections the phone's bottom bar has room for, More aside. */
const BAR_COUNT = 4;

function NavLink({ section, current, onPick }: { section: Section; current: boolean; onPick?: () => void }) {
  const Icon = section.icon;

  return (
    <a
      className="nav-link"
      href={href(section.id)}
      style={hueStyle(section.hue)}
      aria-current={current ? 'page' : undefined}
      onClick={onPick}
    >
      <Icon />
      <span>{section.label}</span>
    </a>
  );
}

export default function App() {
  const [signedIn, setSignedIn] = useState(() => getToken() !== null);
  const [registering, setRegistering] = useState(false);
  const [more, setMore] = useState(false);
  const route = useRoute();

  // Stable identity: the views use this as an effect dependency.
  const signOut = useCallback(() => {
    clearToken();
    setSignedIn(false);
    setRegistering(false);
    setMore(false);
  }, []);

  const signIn = () => {
    setSignedIn(true);
    setRegistering(false);
  };

  if (!signedIn) {
    return (
      <main className="gate" style={hueStyle(HUES.today)}>
        <h1>RandomTaskTrack</h1>
        {registering ? (
          <Register onSignedIn={signIn} onCancel={() => setRegistering(false)} />
        ) : (
          <Login onSignedIn={signIn} onRegister={() => setRegistering(true)} />
        )}
      </main>
    );
  }

  const section = SECTIONS.find((s) => s.id === route.section) ?? SECTIONS[0];
  const view = section.views.find((v) => v.id === route.view) ?? section.views[0];
  const View = view.component;
  const overflow = SECTIONS.slice(BAR_COUNT);

  return (
    <div className="shell" style={hueStyle(section.hue)}>
      <nav className="rail" aria-label="Sections">
        {SECTIONS.map((s) => (
          <NavLink key={s.id} section={s} current={s === section} />
        ))}

        <button
          type="button"
          className="nav-link nav-more"
          aria-current={overflow.includes(section) ? 'page' : undefined}
          onClick={() => setMore(true)}
        >
          <Ellipsis />
          <span>More</span>
        </button>

        <button type="button" className="nav-link nav-out" onClick={signOut}>
          <LogOut />
          <span>Sign out</span>
        </button>
      </nav>

      <main className="main">
        <PageContext value={{ section, viewId: view.id }}>
          {/* Remounting on every switch is deliberate: each view re-reads on
              mount, which is also how a chat turn's writes reach the board. */}
          <View key={`${section.id}/${view.id}`} onUnauthorized={signOut} />
        </PageContext>
      </main>

      {more && (
        <Sheet title="More" onClose={() => setMore(false)}>
          <nav className="sheet-body more-list" aria-label="More sections">
            {overflow.map((s) => (
              <NavLink key={s.id} section={s} current={s === section} onPick={() => setMore(false)} />
            ))}
            <button type="button" className="nav-link" onClick={signOut}>
              <LogOut />
              <span>Sign out</span>
            </button>
          </nav>
        </Sheet>
      )}

      <ConfirmHost />
    </div>
  );
}
