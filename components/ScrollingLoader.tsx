/*
 * From Uiverse.io by andrew-manzyk - https://uiverse.io/andrew-manzyk/unlucky-mouse-21
 * MIT License, Copyright (c) andrew-manzyk (Andrew Manzyk)
 */

import styles from "./ScrollingLoader.module.css";

export default function ScrollingLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div className={styles.scrollingLoader} role="status" aria-label={label}>
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className={styles.scrollingLoaderText} aria-hidden="true">
          <span>{label}</span>
        </div>
      ))}
      <div className={styles.scrollingLoaderLine} aria-hidden="true" />
    </div>
  );
}
