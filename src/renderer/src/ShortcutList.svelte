<script lang="ts">
  import { SHORTCUT_GROUPS } from './shortcuts'
</script>

{#each SHORTCUT_GROUPS as group}
  <section class="group">
    <h3>{group.title}</h3>
    <dl>
      {#each group.shortcuts as shortcut}
        <div class="row">
          <dt>
            {#each shortcut.keys as key}
              <kbd>{key}</kbd>
            {/each}
          </dt>
          <dd>{shortcut.action}</dd>
        </div>
      {/each}
    </dl>
  </section>
{/each}

<style>
  .group + .group {
    margin-top: 22px;
  }

  h3 {
    margin: 0 0 8px;
    color: var(--muted);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  dl {
    display: grid;
    gap: 7px;
    margin: 0;
  }

  .row {
    display: grid;
    grid-template-columns: 104px minmax(0, 1fr);
    gap: 16px;
    align-items: baseline;
  }

  dt {
    display: flex;
    gap: 4px;
    justify-content: flex-end;
  }

  dd {
    margin: 0;
    font-size: 13px;
    line-height: 1.4;
  }

  kbd {
    min-width: 22px;
    padding: 2px 6px;
    color: var(--ink);
    font-family: inherit;
    font-size: 11px;
    line-height: 1.3;
    text-align: center;
    background: #f3efe6;
    border: 1px solid rgb(58 54 48 / 14%);
    border-radius: 3px;
  }
</style>
