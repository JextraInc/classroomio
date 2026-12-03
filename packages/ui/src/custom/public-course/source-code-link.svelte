<script lang="ts">
  import { cn } from '../../tools';

  interface Props {
    class?: string;
  }

  let { class: className }: Props = $props();
</script>

<!--
  Jextra runs a modified ClassroomIO. Its AGPL-3.0 license (section 13) requires
  offering the modified source to everyone who uses it over the network.
-->
<a
  href="https://github.com/JextraInc/classroomio/tree/jextra"
  target="_blank"
  rel="noopener noreferrer"
  class={cn(
    'ui:text-xs ui:text-muted-foreground ui:underline-offset-2 ui:hover:text-foreground ui:hover:underline',
    className
  )}
>
  Source code
</a>
