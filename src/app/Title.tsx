import { Body1, Title3 } from '@fluentui/react-components';

/** A shield with a healing cross, as on the browser tab (public/favicon.svg). */
function Emblem() {
  return (
    <svg
      className="title-emblem"
      viewBox="0 0 32 32"
    >
      <path
        className="title-shield"
        d="M16 1.500 29 6v10c0 7.500-5.500 12-13 14.500C8.500 28 3 23.500 3 16V6z"
      />
      <path
        className="title-cross"
        d="M13 8.500h6V13h4.500v6H19v4.500h-6V19H8.500v-6H13z"
      />
    </svg>
  );
}

export function Title() {
  return (
    <header className="title">
      <div>
        {/* The emblem stands in for the "o", so the name is also given in full. */}
        <Title3
          as="h1"
          aria-label="Healing Simulator"
        >
          <span aria-hidden="true">
            Healing Simulat
            <Emblem />r
          </span>
        </Title3>
        <Body1 as="p">Keep your group alive!</Body1>
      </div>
    </header>
  );
}
