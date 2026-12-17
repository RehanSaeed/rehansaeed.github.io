<script lang="ts">
import {
  defineComponent,
  Comment,
  Fragment,
  Text,
  h,
  isVNode,
  normalizeClass,
  normalizeStyle,
} from "vue";

// Vue's stringifyStyle lives in @vue/shared, which the browser build of vue doesn't re-export.
const stringifyStyle = (style: ReturnType<typeof normalizeStyle>): string =>
  typeof style === "string"
    ? style
    : Object.entries(style ?? {})
        .flatMap(([key, value]: [string, unknown]) => {
          if (typeof value !== "string" && typeof value !== "number") {
            return [];
          }
          const name = key.startsWith("--")
            ? key
            : key.replace(/\B([A-Z])/g, "-$1").toLowerCase();
          return [`${name}:${value};`];
        })
        .join("");

const escapeHtml = (value: unknown): string =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

// Serialises the slotted SVG vnodes to markup so they can be used as a CSS mask image.
const toHtml = (vnodes: readonly unknown[] | undefined): string =>
  (vnodes ?? [])
    .map((vnode) => {
      if (vnode == null || typeof vnode === "boolean") {
        return "";
      }
      if (!isVNode(vnode)) {
        return escapeHtml(vnode);
      }
      if (vnode.type === Comment) {
        return "";
      }
      if (vnode.type === Text) {
        return escapeHtml(vnode.children);
      }
      if (vnode.type === Fragment) {
        return Array.isArray(vnode.children) ? toHtml(vnode.children) : "";
      }
      if (typeof vnode.type !== "string") {
        return "";
      }

      const properties: Record<string, unknown> = vnode.props ?? {};
      const attributes = Object.entries(properties)
        .filter(
          ([name, value]) =>
            value != null &&
            value !== false &&
            name !== "key" &&
            name !== "ref" &&
            !/^on[A-Z]/.test(name),
        )
        .map(([name, value]) => {
          if (name === "class") {
            value = normalizeClass(value);
          } else if (name === "style") {
            value = stringifyStyle(normalizeStyle(value));
          }
          return value === true
            ? ` ${name}`
            : ` ${name}="${escapeHtml(value)}"`;
        })
        .join("");
      const childNodes: unknown = vnode.children;
      const children = Array.isArray(childNodes)
        ? toHtml(childNodes)
        : childNodes != null
          ? escapeHtml(childNodes)
          : "";
      return `<${vnode.type}${attributes}>${children}</${vnode.type}>`;
    })
    .join("");

export default defineComponent({
  name: "u-skeleton",
  props: {
    /** Whether the skeleton represents content that is still loading. */ isBusy:
      {
        default: true,
        type: Boolean,
      },
    /** CSS repeat behaviour of the skeleton's SVG mask. */ maskRepeat: {
      default: "no-repeat space",
      type: String,
    },
  },
  setup(props, { slots }) {
    // Apply the mask only after mounting so the server and hydration renders match.
    const isMounted = useMounted();
    return () => {
      // Calling the slot here tracks its reactive dependencies, so the mask updates when they change.
      const svg = toHtml(slots.default?.());
      let style: string | undefined;
      if (isMounted.value) {
        const maskImage = `url('data:image/svg+xml;base64,${btoa(svg)}')`;
        style = `-webkit-mask-image: ${maskImage}; mask-image: ${maskImage}; -webkit-mask-repeat: ${props.maskRepeat}; mask-repeat: ${props.maskRepeat};`;
      }
      return h("div", {
        class: "skeleton",
        "aria-busy": props.isBusy,
        style,
      });
    };
  },
});
</script>
<style lang="scss">
@scope (.skeleton) to (:scope .skeleton) {
  :scope {
    background: var(--global-skeleton-dark-color);
    cursor: progress;
    overflow: hidden;
    position: relative;

    @media (prefers-reduced-motion: no-preference) {
      animation: skeleton-animation 2s infinite linear;
      background: linear-gradient(
          to right,
          var(--global-skeleton-light-color) 0%,
          var(--global-skeleton-dark-color) 30%,
          var(--global-skeleton-dark-color) 70%,
          var(--global-skeleton-light-color) 100%
        )
        0 0 / 200% 100% var(--global-skeleton-dark-color);
    }

    @keyframes skeleton-animation {
      100% {
        background-position: -200% 0;
      }
    }
  }
}
</style>
