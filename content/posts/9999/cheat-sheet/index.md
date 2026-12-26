---
title: "Cheat Sheet"
description: "Shows how to use markdown"
author: "Muhammad Rehan Saeed"
permalink: "/cheat-sheet/"
heroImage: "/images/hero/Microsoft-.NET-1366x768.png"
date: "2020-03-04T11:22:33Z"
dateModified: "2020-04-22T11:22:33Z"
published: false
tableOfContents: true
categories:
  - "Foo"
tags:
  - "Foo"
---

# Heading 1 Heading 1 Heading 1 Heading 1

## Heading 2 Heading 2 Heading 2 Heading 2

### Heading 3 Heading 3 Heading 3 Heading 3

#### Heading 4 Heading 4 Heading 4 Heading 4

##### Heading 5 Heading 5 Heading 5 Heading 5

###### Heading 6 Heading 6 Heading 6 Heading 6

# Paragraphs

Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent condimentum dolor in tellus dictum, vel pharetra lacus ultricies. Phasellus porttitor scelerisque elit et ultrices. Donec auctor sapien finibus metus commodo, nec tempus tortor interdum. Vestibulum porttitor venenatis eros quis lacinia.

Duis aliquet ex eu scelerisque ultricies. Nam ac sagittis ligula. Vestibulum velit erat, tristique nec elit nec, venenatis ullamcorper mi. Aliquam sollicitudin finibus enim in volutpat. Duis cursus hendrerit turpis, vitae porta mi euismod rutrum. Suspendisse blandit aliquet rutrum. Nunc nec pharetra magna. Maecenas posuere in leo vitae tempus. Suspendisse potenti. Duis sed faucibus massa.

# Formatting

**Bold**, _Italic_, ~~Strikethrough~~,

# Links

[Link](https://example.com)
[Empty Link](<>)

# Horizontal Rule

---

# Lists

- Lorem ipsum dolor sit amet, consectetur adipiscing elit.
- Lorem ipsum dolor sit amet, consectetur adipiscing elit.
- Lorem ipsum dolor sit amet, consectetur adipiscing elit.

1. Lorem ipsum dolor sit amet, consectetur adipiscing elit.
2. Lorem ipsum dolor sit amet, consectetur adipiscing elit.
3. Lorem ipsum dolor sit amet, consectetur adipiscing elit.

- Lorem ipsum dolor sit amet, consectetur adipiscing elit.
  - Lorem ipsum dolor sit amet, consectetur adipiscing elit.
  - Lorem ipsum dolor sit amet, consectetur adipiscing elit.
  - Lorem ipsum dolor sit amet, consectetur adipiscing elit.
- Lorem ipsum dolor sit amet, consectetur adipiscing elit.
  1. Lorem ipsum dolor sit amet, consectetur adipiscing elit.
  2. Lorem ipsum dolor sit amet, consectetur adipiscing elit.
  3. Lorem ipsum dolor sit amet, consectetur adipiscing elit.

# Blockquotes

> Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent condimentum dolor in tellus dictum, vel pharetra lacus ultricies.

With line break:

> Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent condimentum dolor in tellus dictum, vel pharetra lacus ultricies.
>
> Phasellus porttitor scelerisque elit et ultrices. Donec auctor sapien finibus metus commodo, nec tempus tortor interdum. Vestibulum porttitor venenatis eros quis lacinia.

With `<cite>`:

> Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent condimentum dolor in tellus dictum, vel pharetra lacus ultricies.
>
> Phasellus porttitor scelerisque elit et ultrices. Donec auctor sapien finibus metus commodo, nec tempus tortor interdum. Vestibulum porttitor venenatis eros quis lacinia.
>
> <footer><cite>Muhammad Rehan Saeed</cite></footer>

# Tables

| Tables        |      Are      |  Cool |
| ------------- | :-----------: | ----: |
| col 3 is      | right-aligned | $1600 |
| col 2 is      |   centered    |   $12 |
| zebra stripes |   are neat    |    $1 |
| zebra stripes |   are neat    |    $1 |
| zebra stripes |   are neat    |    $1 |
| zebra stripes |   are neat    |    $1 |
| zebra stripes |   are neat    |    $1 |
| zebra stripes |   are neat    |    $1 |

# Custom Containers

::: tip Title
This is a tip
:::

::: warning Title
This is a warning
:::

::: danger Title
This is a dangerous warning
:::

::: details Title
Some Code
:::

# Keyboard

Writing `||CTRL+C||` looks like ||CTRL+C|| and outputs `<kbd>CTRL+C</kbd>`.

# Syntax Highlighting

This is `inline` code.

```
// No Language
```

```js [Code Title Code Title]
// Code Title
```

```js line-numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
// Line Numbers
```

```js
// Line Highlight
export default {
  data() {
    return {
      msg: "Line Highlight",
    };
  },
};
```

```js{2,4-5}
// Line Highlight
export default {
  data () {
    return {
      msg: 'Line Highlight'
    }
  }
}
```

```powershell
docker image build --tag foo:1.0.0 --label "build"="123" --label "changeset"="0d9c7d3b77817caab3977b16d1d76bb3eb024837" .
```

```js [Code Title Code Title Code Title Code Title Code Title Code Title Code Title Code Title Code Title Code Title Code Title Code Title Code Title Code Title] {2,4-5,9-10} line-numbers
// Code Title, Line Numbers, Line Highlight ----------------------------------------------
// Code Title, Line Numbers, Line Highlight
// Code Title, Line Numbers, Line Highlight
// Code Title, Line Numbers, Line Highlight
// Code Title, Line Numbers, Line Highlight
// Code Title, Line Numbers, Line Highlight
// Code Title, Line Numbers, Line Highlight
// Code Title, Line Numbers, Line Highlight
export default {
  data() {
    return {
      msg: "All",
    };
  },
};
```

## Alternative Code Tabs

Wrap two or more fenced code blocks in `::: code-group`. The language controls syntax highlighting, and the title in square brackets becomes the tab label. For example, use `bash [Bash]` and `powershell [PowerShell]` to create these two tabs:

::: code-group

```bash [Bash]
printf '%s\n' "Hello <world> & friends"
```

```powershell [PowerShell]
Write-Output "Hello <world> & friends"
```

:::

# Math

```
This is $ (a+b)^2 = a^2 + 2ab + b^2 $ inline math.
```

This is $ (a+b)^2 = a^2 + 2ab + b^2 $ inline math.

```
$$
(a+b)^2 = a^2 + 2ab + b^2
$$
```

$$
(a+b)^2 = a^2 + 2ab + b^2
$$

# Mermaid

```
flowchart TD
  A --> B
  A --> C
```

```mermaid
flowchart TD
  A --> B
  A --> C
```

```
flowchart TD
  A[Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent condimentum dolor in tellus dictum, vel pharetra lacus ultricies. Phasellus porttitor scelerisque elit et ultrices.] --> B
```

```mermaid
flowchart TD
  A[Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent condimentum dolor in tellus dictum, vel pharetra lacus ultricies. Phasellus porttitor scelerisque elit et ultrices.] --> B
```

# Embed Code Snippets

`embed:foo.cs`

# Embed Images

![Code](./images/Code-1600x900.jpg)

To add a caption, wrap the Markdown image in `<figure>` and put a `<figcaption>` after it. Keep the blank lines around the Markdown image so it is parsed as Markdown rather than HTML:

```markdown
<figure>

![Code](./images/Code-1600x900.jpg)

<figcaption>A code-themed illustration.</figcaption>
</figure>
```

<figure>

![Code](./images/Code-1600x900.jpg)

<figcaption>A code-themed illustration.</figcaption>
</figure>

# Carousel

![A code illustration in the first image-only gallery slide.](./images/Code-1600x900.jpg)

![CSS3 logo on a blue background.](/images/hero/CSS-1600x900.png)

![Web Components graphic with an HTML5 shield and connecting braces.](/images/hero/Web-Components-1600x900.png)

![A collage of static site generator logos.](/images/hero/Static-Site-Generators-1600x900.png)

![OpenTelemetry telescope logo.](/images/hero/Open-Telemetry-1600x900.png)

---

<figure>

[![A linked code illustration in the first gallery slide.](./images/Code-1600x900.jpg)](/css-general-rules-of-thumb/)

<figcaption>The first gallery image retains its link.</figcaption>
</figure>

<figure>

![CSS3 logo on a blue background.](/images/hero/CSS-1600x900.png)

<figcaption>The second gallery image retains its caption.</figcaption>
</figure>

<figure>

![Web Components graphic with an HTML5 shield and connecting braces.](/images/hero/Web-Components-1600x900.png)

<figcaption>The third gallery image shows Web Components artwork.</figcaption>
</figure>

<figure>

![A collage of static site generator logos.](/images/hero/Static-Site-Generators-1600x900.png)

<figcaption>The fourth gallery image shows a selection of static site generators.</figcaption>
</figure>

<figure>

![OpenTelemetry telescope logo.](/images/hero/Open-Telemetry-1600x900.png)

<figcaption>The fifth gallery image shows OpenTelemetry artwork.</figcaption>
</figure>

<figure>

![HAL 9000's lens beside the words "I'm afraid I can't do that, Dave."](/images/hero/HAL-9000-Prop-1600x900.png)

<figcaption>The sixth gallery image demonstrates the last endpoint.</figcaption>
</figure>

# Embed Videos

```html
<video
  src="/videos/threeui-demonstration-960x720.mp4"
  controls
  playsinline
  preload="metadata"
  width="960"
  height="720"
  aria-label="ThreeUI demonstration of interactive Three.js components and landing pages">
  <a href="https://example.com/">Watch the video demonstration.</a>
</video>
```

<video
  src="/videos/threeui-demonstration-960x720.mp4"
  controls
  playsinline
  preload="metadata"
  width="960"
  height="720"
  aria-label="ThreeUI demonstration of interactive Three.js components and landing pages">
<a href="https://x.com/MengTo/status/2090817187900780961/video/1">Watch the video demonstration.</a>
</video>

```html
<figure>
  <video
    src="/videos/threeui-demonstration-960x720.mp4"
    controls
    playsinline
    preload="metadata"
    width="960"
    height="720"
    aria-label="ThreeUI demonstration of interactive Three.js components and landing pages">
    <a href="https://example.com/">Watch the video demonstration.</a>
  </video>
  <figcaption>
    Video demonstration by <a href="https://example.com/">Example Author</a>.
    <a href="https://example.com/">Source</a>.
  </figcaption>
</figure>
```

<figure>
  <video
    src="/videos/threeui-demonstration-960x720.mp4"
    controls
    playsinline
    preload="metadata"
    width="960"
    height="720"
    aria-label="Captioned ThreeUI demonstration of interactive Three.js components and landing pages">
    <a href="https://x.com/MengTo/status/2090817187900780961/video/1">Watch the video demonstration.</a>
  </video>
  <figcaption>
    ThreeUI demonstration by <a href="https://mengto.com/">Meng To</a>.
    <a href="https://x.com/MengTo/status/2090817187900780961/video/1">Source on X</a>.
  </figcaption>
</figure>

# Embed Youtube Video

https://www.youtube.com/watch?v=PGM_uBy99GA

# Embed Youtube Playlist

https://www.youtube.com/playlist?list=PLUAZAVKVXTmQEF67lddyErymHlBDaPpjU
