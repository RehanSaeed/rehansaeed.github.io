<template>
  <u-intersect root-margin="200px" @change="onIntersectionChange">
    <figure
      class="location-map"
      :class="{ 'location-map--interactive': mapReady }"
      :tabindex="mapReady ? -1 : 0"
      @focusin="loadMap"
      @pointerdown="loadMap">
      <div class="location-map__viewport">
        <div
          ref="mapContainer"
          class="location-map__canvas"
          role="region"
          aria-label="Interactive map showing East London and your approximate location when available"
          :aria-hidden="!mapReady"
          :inert="!mapReady" />
        <svg
          ref="connectionMotionOverlay"
          class="location-map__connection-motion"
          :class="{
            'location-map__connection-motion--active':
              mapReady && distanceMiles !== undefined,
          }"
          aria-hidden="true">
          <path
            class="location-map__connection-motion-path"
            id="location-map-connection-motion-path"
            ref="connectionMotionPath" />
          <circle class="location-map__connection-motion-dot" r="3" />
        </svg>
        <svg
          class="location-map__illustration"
          viewBox="0 0 640 400"
          role="img"
          :aria-hidden="mapReady"
          aria-label="Map of the British Isles with my avatar marking East London, United Kingdom">
          <defs>
            <clipPath :id="avatarClipId">
              <circle cx="0" cy="-62" r="31" />
            </clipPath>
          </defs>
          <path
            class="location-map__grid"
            d="M0 100H640M0 200H640M0 300H640M160 0V400M320 0V400M480 0V400" />
          <!-- Public-domain Natural Earth 1:110m country outlines, projected from
           longitude -15..15 and latitude 60..47 into this viewBox.
           https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson -->
          <g class="location-map__land">
            <path
              d="M555.3 35.2L564.7 17.5L582.4 -3.6L589.5 -39.8L575.8 -55.4L574.5 -96.3L588.4 -125.1L609.5 -124.6L617.0 -136.8L609.2 -147.3L642.3 -190.6L663.7 -224.7L677.7 -246.6L698.2 -246.5L703.9 -263.6L744.1 -258.7L747.2 -278.9L760.4 -280.2L788.9 -265.1L822.2 -244.2L822.7 -196.8L829.9 -184.8L793.2 -176.1L772.6 -154.6L775.9 -135.8L741.9 -111.1L700.8 -84.6L685.2 -41.3L700.4 -19.6L720.8 -2.5L701.2 32.2L679.0 39.4L670.9 91.0L658.8 119.9L632.9 116.9L620.8 141.3L596.1 142.7L589.3 113.6L571.5 78.7L555.3 35.2Z" />
            <path
              d="M821.0 187.3L821.9 200.9L827.8 212.6L827.7 224.9L814.9 231.2L821.5 245.4L821.9 259.1L832.6 286.0L830.4 294.6L819.8 298.2L800.4 323.8L805.9 337.6L801.2 335.8L781.0 324.0L765.6 328.3L755.5 325.2L742.9 331.8L732.2 320.9L723.4 325.1L722.2 323.2L712.4 308.0L696.5 306.2L694.5 296.5L679.9 293.1L676.7 301.1L665.1 294.7L666.4 286.2L650.5 283.5L640.4 273.6L631.6 254.0L633.3 243.4L628.0 226.9L620.3 216.0L626.2 207.7L621.2 192.1L635.8 183.1L669.1 168.8L696.0 158.4L717.2 163.6L718.9 171.1L739.4 171.5L765.7 175.0L804.9 174.5L815.9 177.8L821.0 187.3Z" />
            <path
              d="M682.2 365.4L680.6 378.0L668.6 378.1L672.7 384.7L665.6 404.5L661.6 409.7L642.9 410.5L632.2 417.5L614.5 415.1L584.0 407.2L579.3 396.4L558.2 401.8L555.7 407.7L542.8 403.3L531.9 402.4L522.2 396.8L525.5 389.3L524.7 383.8L531.1 382.1L541.9 390.7L544.9 382.6L563.8 383.9L579.0 378.4L589.2 379.3L595.9 385.6L597.9 380.4L594.9 360.3L602.5 356.4L610.0 342.2L625.9 352.1L637.9 339.6L645.4 337.3L662.0 346.6L672.0 345.1L681.8 350.9L680.1 354.8L682.2 365.4Z" />
            <path
              d="M524.7 383.8L525.5 389.3L522.2 396.8L531.9 402.4L542.8 403.3L541.1 415.9L531.7 421.1L515.9 417.2L511.3 429.6L501.1 430.6L497.4 425.7L485.5 436.2L475.2 437.6L466.0 431.0L458.7 417.5L448.5 422.4L448.8 408.4L464.4 391.1L463.7 383.3L473.4 386.2L479.3 380.9L497.4 381.1L501.8 374.4L524.7 383.8Z" />
            <path
              d="M448.9 303.8L453.2 310.7L452.0 324.2L445.8 324.8L441.0 322.2L443.4 304.9L448.9 303.8Z" />
            <path
              d="M640.4 273.6L650.5 283.5L666.4 286.2L665.1 294.7L676.7 301.1L679.9 293.1L694.5 296.5L696.5 306.2L712.4 308.0L722.2 323.2L715.8 323.2L712.5 328.8L707.6 330.1L706.2 337.1L702.2 338.6L701.6 341.4L694.3 344.6L684.8 344.1L681.8 350.9L672.0 345.1L662.0 346.6L645.4 337.3L637.9 339.6L625.9 352.1L610.0 342.2L598.0 329.0L587.1 321.6L584.9 308.6L581.1 299.5L596.6 292.8L604.5 285.1L619.9 279.2L625.2 273.3L630.8 276.9L640.4 273.6Z" />
            <path
              d="M187.8 188.7L171.7 182.3L158.5 182.8L162.9 166.3L158.5 149.8L176.3 148.5L199.2 167.6L187.8 188.7ZM254.0 202.9L257.2 185.1L242.9 166.1L242.6 165.7L216.7 160.3L211.6 152.0L219.3 138.2L212.3 129.7L200.8 144.3L199.6 114.6L188.8 98.9L196.5 67.1L213.1 42.2L230.2 44.6L255.9 42.0L233.1 75.3L254.8 71.1L278.2 71.2L272.6 96.3L253.5 123.9L275.5 125.8L277.2 129.1L296.2 165.4L310.8 170.3L323.9 205.4L330.0 217.5L355.9 223.4L353.3 243.1L342.4 252.1L350.9 268.0L331.7 284.1L303.2 283.8L266.9 292.3L256.9 286.2L242.8 300.7L223.1 297.2L208.1 308.9L196.8 302.8L228.1 270.5L247.1 263.8L213.7 258.7L207.6 246.4L229.9 236.9L218.2 220.3L222.3 200.2L254.0 202.9Z" />
            <path
              d="M187.8 188.7L191.3 210.7L175.2 238.2L137.4 256.3L107.2 251.7L124.5 219.5L113.3 188.3L142.3 164.2L158.5 149.8L162.9 166.3L158.5 182.8L171.7 182.3L187.8 188.7Z" />
            <path
              d="M452.0 324.2L462.0 332.2L492.8 337.9L482.0 359.0L479.3 380.9L473.4 386.2L463.7 383.3L464.4 391.1L448.8 408.4L448.5 422.4L458.7 417.5L466.0 431.0L465.1 439.7L471.4 451.3L464.0 460.7L469.5 484.5L481.1 488.4L478.6 501.7L459.3 519.1L417.2 510.8L386.1 520.8L383.7 539.3L359.0 543.3L335.0 529.4L327.2 536.0L287.9 522.0L279.4 510.1L290.5 491.6L294.5 430.3L272.5 398.0L256.8 382.5L224.2 370.6L222.0 348.2L249.7 341.5L285.5 349.4L278.8 314.6L298.9 327.8L348.6 303.8L355.0 278.6L373.6 272.4L376.7 283.2L386.6 283.7L396.5 296.0L411.4 310.5L422.4 308.1L441.0 322.2L445.8 324.8L452.0 324.2Z" />
            <path
              d="M451.3 283.0L448.9 303.8L443.4 304.9L441.0 322.2L422.4 308.1L411.4 310.5L396.5 296.0L386.6 283.7L376.7 283.2L373.6 272.4L390.7 266.3L406.3 268.7L426.1 262.3L439.6 275.8L451.3 283.0Z" />
            <path
              d="M467.3 200.5L471.3 211.0L466.0 239.1L460.6 250.7L447.8 250.7L451.3 283.0L439.6 275.8L426.1 262.3L406.3 268.7L390.7 266.3L401.7 257.8L420.4 212.6L449.6 199.7L467.3 200.5Z" />
            <path
              d="M621.2 192.1L626.2 207.7L620.3 216.0L628.0 226.9L633.3 243.4L631.6 254.0L640.4 273.6L630.8 276.9L625.2 273.3L619.9 279.2L604.5 285.1L596.6 292.8L581.1 299.5L584.9 308.6L587.1 321.6L598.0 329.0L610.0 342.2L602.5 356.4L594.9 360.3L597.9 380.4L595.9 385.6L589.2 379.3L579.0 378.4L563.8 383.9L544.9 382.6L541.9 390.7L531.1 382.1L524.7 383.8L501.8 374.4L497.4 381.1L479.3 380.9L482.0 359.0L492.8 337.9L462.0 332.2L452.0 324.2L453.2 310.7L448.9 303.8L451.3 283.0L447.8 250.7L460.6 250.7L466.0 239.1L471.3 211.0L467.3 200.5L471.5 194.0L489.3 192.4L493.3 199.1L507.7 184.0L502.9 172.4L501.9 155.0L518.0 159.1L531.7 154.4L532.0 166.3L553.6 173.4L553.4 184.3L575.1 178.6L587.1 170.1L611.1 182.3L621.2 192.1Z" />
            <path
              d="M531.7 154.4L518.0 159.1L501.9 155.0L493.2 137.9L492.6 106.5L496.1 98.2L502.3 88.9L521.1 87.0L528.5 78.5L545.7 69.8L545.0 85.7L538.7 95.7L541.2 104.3L552.8 109.0L547.6 120.6L541.2 117.2L525.9 139.4L531.7 154.4ZM583.9 119.6L590.7 135.1L577.9 160.0L555.6 142.6L552.6 129.8L583.9 119.6Z" />
            <path
              d="M983.5 -294.1L947.2 -281.8L930.0 -278.9L939.0 -300.5L911.6 -312.7L878.5 -302.3L868.0 -279.8L847.7 -266.1L824.8 -273.6L796.9 -272.1L773.2 -288.3L760.4 -280.2L747.2 -278.9L744.1 -258.7L703.9 -263.6L698.2 -246.5L677.7 -246.6L663.7 -224.7L642.3 -190.6L609.2 -147.3L617.0 -136.8L609.5 -124.6L588.4 -125.1L574.5 -96.3L575.8 -55.4L589.5 -39.8L582.4 -3.6L564.7 17.5L555.3 35.2L540.9 16.3L498.8 51.9L470.4 59.1L440.9 43.4L433.2 10.4L426.5 -60.6L446.1 -80.4L502.5 -106.3L544.6 -138.0L583.6 -180.9L634.9 -240.3L670.6 -263.5L729.3 -302.1L776.1 -315.5L811.2 -313.9L843.7 -339.4L882.6 -338.0L920.9 -344.2L987.6 -321.7L960.1 -313.4L983.5 -294.1Z" />
          </g>
          <g class="location-map__labels" aria-hidden="true">
            <text x="84" y="286">Ireland</text>
            <text x="193" y="104">United</text>
            <text x="193" y="124">Kingdom</text>
            <text x="342" y="375">France</text>
            <text class="location-map__sea-label" x="364" y="135">
              North Sea
            </text>
          </g>
          <!-- East London: 51.54 N, 0.005 W, using the same projection as the land. -->
          <g class="location-map__pin" transform="translate(319.9 260.3)">
            <circle class="location-map__halo" r="13" />
            <circle r="4" />
            <path d="M0 0C-8-16-36-40-36-62a36 36 0 1 1 72 0C36-40 8-16 0 0Z" />
            <image
              href="/images/author/Muhammad-Rehan-Saeed/Logo-192x192.png"
              :clip-path="`url(#${avatarClipId})`"
              x="-31"
              y="-93"
              width="62"
              height="62" />
          </g>
          <text class="location-map__city" x="349" y="279">East London</text>
        </svg>
      </div>
      <div class="location-map__marker-template" aria-hidden="true">
        <div ref="markerTemplate" class="location-map__marker">
          <svg
            class="location-map__marker-shape"
            viewBox="0 0 72 98"
            aria-hidden="true">
            <path
              d="M36 98C28 82 0 58 0 36a36 36 0 1 1 72 0C72 58 44 82 36 98Z" />
          </svg>
          <NuxtPicture
            class="location-map__portrait"
            :img-attrs="{ class: 'location-map__avatar' }"
            format="avif"
            legacy-format="png"
            src="/images/author/Muhammad-Rehan-Saeed/Logo-192x192.png"
            alt=""
            width="62"
            height="62"
            sizes="62px"
            loading="eager" />
        </div>
        <div
          ref="visitorTemplate"
          class="location-map__visitor"
          role="img"
          aria-label="Your approximate location">
          <svg
            class="location-map__marker-shape"
            viewBox="0 0 72 98"
            aria-hidden="true">
            <path
              d="M36 98C28 82 0 58 0 36a36 36 0 1 1 72 0C72 58 44 82 36 98Z" />
            <circle class="location-map__visitor-face" cx="36" cy="36" r="28" />
            <text
              class="location-map__visitor-text"
              x="36"
              y="42"
              text-anchor="middle">
              You
            </text>
          </svg>
          <span class="location-map__visitor-label">You (approx.)</span>
        </div>
      </div>
      <figcaption
        class="location-map__caption"
        aria-live="polite"
        aria-atomic="true">
        I'm from East London<span v-if="distanceMiles !== undefined"
          >, roughly
          <em>{{ distanceMiles.toLocaleString("en-GB") }} miles</em> away from
          your current location, according to your IP address</span
        >.
        <small v-if="!mapReady">
          Map data:
          <a href="https://www.naturalearthdata.com/">Natural Earth</a>
        </small>
      </figcaption>
      <p v-if="mapStatus" class="location-map__notice" role="status">
        {{ mapStatus }}
      </p>
      <p v-if="locationStatus" class="location-map__notice" role="status">
        {{ locationStatus }}
      </p>
    </figure>
  </u-intersect>
</template>

<script setup lang="ts">
import type { Map as MapLibreMap, Marker as MapLibreMarker } from "maplibre-gl";
import { z } from "zod";
import { distanceInMiles } from "#shared/utils/location";

const london: [number, number] = [-0.005, 51.54];
const europe: [[number, number], [number, number]] = [
  [-14, 34],
  [36, 65],
];
const coordinate = (min: number, max: number) =>
  z.string().trim().min(1).transform(Number).pipe(z.number().min(min).max(max));
const locationSchema = z.object({
  longitude: coordinate(-180, 180),
  latitude: coordinate(-85, 85),
});
const avatarClipId = `${useId()}-location-avatar`;
const colorMode = useColorMode();
const mapContainer = ref<HTMLDivElement>();
const connectionMotionOverlay = ref<SVGSVGElement>();
const connectionMotionPath = ref<SVGPathElement>();
const markerTemplate = ref<HTMLDivElement>();
const visitorTemplate = ref<HTMLDivElement>();
const mapReady = ref(false);
const mapStatus = ref("");
const locationStatus = ref("");
const distanceMiles = ref<number>();
const tileOrigin = "https://tiles.openfreemap.org";
const started = ref(false);
// Connect to the tile server while MapLibre downloads, only once loading starts.
useHead({
  link: computed(() =>
    started.value
      ? [{ rel: "preconnect", href: tileOrigin, crossorigin: "anonymous" }]
      : [],
  ),
});
let map: MapLibreMap | undefined;
let marker: MapLibreMarker | undefined;
let visitorMarker: MapLibreMarker | undefined;
let visitorLocation: [number, number] | undefined;
let locationController: AbortController | undefined;
const preferredMotion = usePreferredReducedMotion();
let reduceMotion = false;
let styleReady = false;
let userMovedMap = false;
let disposed = false;
let hasScrolled = false;
let nearViewport = false;
const isDisposed = () => disposed;

const mapStyle = () => {
  return document.documentElement.dataset.theme === "dark"
    ? `${tileOrigin}/styles/dark`
    : `${tileOrigin}/styles/positron`;
};

const createMarker = (
  maplibregl: typeof import("maplibre-gl"),
  template: HTMLElement | undefined,
  position: [number, number],
) => {
  const element = template?.cloneNode(true);
  if (!map || !(element instanceof HTMLElement)) {
    throw new Error("Could not create the location marker.");
  }
  return new maplibregl.Marker({ element, anchor: "bottom" })
    .setLngLat(position)
    .addTo(map);
};

const { start: startAttributionTimeout, stop: stopAttributionTimeout } =
  useTimeoutFn(
    () => {
      const attribution = map
        ?.getContainer()
        .querySelector(".maplibregl-ctrl-attrib");
      if (attribution?.classList.contains("maplibregl-compact-show")) {
        attribution
          .querySelector<HTMLElement>(".maplibregl-ctrl-attrib-button")
          ?.click();
      }
    },
    5000,
    { immediate: false },
  );
const { start: startLocationTimeout, stop: stopLocationTimeout } = useTimeoutFn(
  () => locationController?.abort(),
  8000,
  {
    immediate: false,
  },
);

const removeMap = () => {
  stopAttributionTimeout();
  stopLocationTimeout();
  locationController?.abort();
  visitorMarker?.remove();
  visitorMarker = undefined;
  marker?.remove();
  marker = undefined;
  const previous = map;
  map = undefined;
  previous?.remove();
  mapReady.value = false;
  styleReady = false;
  locationStatus.value = "";
  distanceMiles.value = undefined;
  stopResizeObserver();
};

const failMap = (error: unknown) => {
  console.error(
    "[location-map] Could not load the interactive East London map.",
    error,
  );
  mapStatus.value =
    "The interactive map could not load. Showing a static map of East London.";
  removeMap();
};

const frameMap = (animate: boolean) => {
  if (!map || userMovedMap) {
    return;
  }
  map.fitBounds(
    visitorLocation
      ? [
          [
            Math.min(london[0], visitorLocation[0]),
            Math.min(london[1], visitorLocation[1]),
          ],
          [
            Math.max(london[0], visitorLocation[0]),
            Math.max(london[1], visitorLocation[1]),
          ],
        ]
      : europe,
    {
      padding: {
        top: visitorLocation ? 104 : 48,
        bottom: 24,
        left: 48,
        right: 48,
      },
      maxZoom: visitorLocation ? 12 : 3.2,
      pitch: 0,
      bearing: 0,
      duration: animate && !reduceMotion ? 3000 : 0,
    },
  );
};
const updateConnectionMotionPath = () => {
  if (
    !map ||
    !visitorLocation ||
    !connectionMotionOverlay.value ||
    !connectionMotionPath.value
  ) {
    return;
  }
  const { width, height } = map.getCanvas().getBoundingClientRect();
  const londonPoint = map.project(london);
  const visitorPoint = map.project(visitorLocation);
  connectionMotionOverlay.value.setAttribute(
    "viewBox",
    `0 0 ${width} ${height}`,
  );
  connectionMotionPath.value.setAttribute(
    "d",
    `M${londonPoint.x} ${londonPoint.y}L${visitorPoint.x} ${visitorPoint.y}`,
  );
};
const { stop: stopResizeObserver } = useResizeObserver(mapContainer, () => {
  map?.resize();
  if (mapReady.value) {
    frameMap(false);
    updateConnectionMotionPath();
  }
});

const applyMapPalette = () => {
  if (!map || !mapContainer.value) {
    return;
  }
  try {
    const theme = getComputedStyle(mapContainer.value);
    const colour = (name: string) =>
      theme.getPropertyValue(`--location-map-${name}-color`).trim();
    const land = theme.getPropertyValue("--location-map-land-color").trim();
    const landLabel = theme
      .getPropertyValue("--location-map-land-label-color")
      .trim();
    for (const layer of map.getStyle().layers) {
      if (layer.id.startsWith("visitor-connection")) {
        continue;
      }
      if (layer.type === "background") {
        map.setPaintProperty(layer.id, "background-color", land);
      } else if (
        layer.type === "fill" &&
        (layer["source-layer"] === "water" || layer.id === "water")
      ) {
        map.setPaintProperty(layer.id, "fill-color", colour("water"));
      } else if (layer.type === "fill" && layer.id === "park") {
        map.setPaintProperty(layer.id, "fill-color", colour("park"));
      } else if (layer.type === "fill" && layer.id === "landcover_wood") {
        map.setPaintProperty(layer.id, "fill-color", colour("wood"));
      } else if (
        layer.type === "fill" &&
        layer["source-layer"] === "building"
      ) {
        map.setPaintProperty(layer.id, "fill-color", colour("building"));
      } else if (
        layer.type === "line" &&
        layer["source-layer"] === "waterway"
      ) {
        map.setPaintProperty(layer.id, "line-color", colour("waterway"));
      } else if (
        layer.type === "line" &&
        layer["source-layer"] === "boundary"
      ) {
        map.setPaintProperty(layer.id, "line-color", colour("boundary"));
      } else if (layer.type === "symbol" && layer.layout?.["text-field"]) {
        const water = ["water_name", "waterway"].includes(
          layer["source-layer"] ?? "",
        );
        map.setPaintProperty(layer.id, "text-color", landLabel);
        map.setPaintProperty(
          layer.id,
          "text-halo-color",
          water ? colour("water") : land,
        );
      }
    }
    updateConnection();
  } catch (error) {
    failMap(error);
  }
};

const updateConnection = () => {
  if (!map || !visitorLocation || !styleReady) {
    return;
  }
  const id = "visitor-connection";
  if (map.getSource(id)) {
    return;
  }
  map.addSource(id, {
    type: "geojson",
    data: {
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: [london, visitorLocation],
      },
    },
  });
  const theme = getComputedStyle(map.getContainer());
  const pixels = (name: string) =>
    Number.parseFloat(theme.getPropertyValue(`--location-map-${name}`));
  for (const [layerId, width, colour] of [
    [
      `${id}-outline`,
      pixels("connection-outline-width"),
      theme.getPropertyValue("--location-map-connection-outline-color").trim(),
    ],
    [
      id,
      pixels("connection-width"),
      theme.getPropertyValue("--global-accent-color").trim(),
    ],
  ] as const) {
    map.addLayer(
      {
        id: layerId,
        source: id,
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": colour,
          "line-width": width,
          // Dash units scale with width; align both layers in screen pixels.
          "line-dasharray": [
            pixels("connection-dot-length") / width,
            pixels("connection-gap") / width,
          ],
        },
      },
      map.getStyle().layers.find((layer) => layer.type === "symbol")?.id,
    );
  }
};

const loadVisitorLocation = async (
  maplibregl: typeof import("maplibre-gl"),
) => {
  const controller = new AbortController();
  locationController = controller;
  startLocationTimeout();
  try {
    const response = await fetch("https://get.geojs.io/v1/ip/geo.json", {
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`Location service returned HTTP ${response.status}.`);
    }
    const data: unknown = await response.json();
    const location = locationSchema.parse(data);
    if (disposed || !map) {
      return;
    }
    visitorLocation = [location.longitude, location.latitude];
    distanceMiles.value = Math.round(distanceInMiles(london, visitorLocation));
    visitorMarker = createMarker(
      maplibregl,
      visitorTemplate.value,
      visitorLocation,
    );
    updateConnection();
    updateConnectionMotionPath();
    frameMap(true);
  } catch (error) {
    if (disposed || !map) {
      return;
    }
    visitorMarker?.remove();
    visitorMarker = undefined;
    visitorLocation = undefined;
    distanceMiles.value = undefined;
    console.warn("[location-map] Could not find approximate location.", error);
    locationStatus.value =
      "Your approximate location is unavailable. Showing East London and Europe.";
  } finally {
    if (locationController === controller) {
      stopLocationTimeout();
      locationController = undefined;
    }
  }
};

const updateTheme = () => {
  if (!map) {
    return;
  }
  try {
    styleReady = false;
    map.setStyle(mapStyle(), { diff: false });
  } catch (error) {
    failMap(error);
  }
};

const loadMap = async () => {
  if (isDisposed() || started.value) {
    return;
  }
  started.value = true;
  try {
    const [maplibregl, , { default: workerUrl }] = await Promise.all([
      import("maplibre-gl"),
      import("maplibre-gl/dist/maplibre-gl.css"),
      import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"),
    ]);
    if (disposed) {
      return;
    }
    if (!mapContainer.value) {
      throw new Error("The map container is missing.");
    }
    maplibregl.setWorkerUrl(workerUrl);
    reduceMotion = preferredMotion.value === "reduce";
    map = new maplibregl.Map({
      container: mapContainer.value,
      style: mapStyle(),
      transformRequest: (url) => ({ url, referrerPolicy: "no-referrer" }),
      center: [-15, 54],
      zoom: 1.5,
      cooperativeGestures: true,
      attributionControl: {
        compact: true,
        customAttribution: '<a href="https://www.geojs.io/">GeoJS</a>',
      },
    });
    if (reduceMotion) {
      frameMap(false);
    }
    map.scrollZoom.disable();
    map.on("move", updateConnectionMotionPath);
    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-right",
    );
    marker = createMarker(maplibregl, markerTemplate.value, london);
    map
      .getCanvas()
      .setAttribute("aria-label", "Map showing East London, the UK and Europe");
    map.on("movestart", (event) => {
      if (event.originalEvent) {
        userMovedMap = true;
      }
    });
    map.on("style.load", () => {
      styleReady = true;
      applyMapPalette();
    });
    map.once("error", ({ error }) => {
      failMap(error);
    });
    map.once("load", () => {
      if (disposed || !map) {
        return;
      }
      mapReady.value = true;
      mapStatus.value = "";
      startAttributionTimeout();
      frameMap(true);
      void loadVisitorLocation(maplibregl);
    });
  } catch (error) {
    if (!isDisposed()) {
      failMap(error);
    }
  }
};

const loadOnApproach = () => {
  // Initial visibility on a tall screen is not a request to start WebGL.
  if (hasScrolled && nearViewport) {
    void loadMap();
  }
};

const onIntersectionChange = (entries: IntersectionObserverEntry[]) => {
  nearViewport = entries.some((entry) => entry.isIntersecting);
  loadOnApproach();
};

useEventListener(
  "scroll",
  () => {
    hasScrolled = true;
    loadOnApproach();
  },
  { once: true, passive: true },
);

onMounted(() => {
  hasScrolled = window.scrollY > 0;
});

watch(() => colorMode.value, updateTheme, { flush: "post" });

onBeforeUnmount(() => {
  disposed = true;
  removeMap();
});
</script>

<style lang="scss">
@use "~/assets/style/abstracts/visually-hidden";

.location-map {
  --location-map-aspect-ratio: 8 / 5;
  --location-map-min-block-size: 20rem;
  --location-map-marker-inline-size: 72px;
  --location-map-marker-block-size: 98px;
  --location-map-avatar-size: 62px;
  --location-map-avatar-inset: calc(
    (var(--location-map-marker-inline-size) - var(--location-map-avatar-size)) /
      2
  );
  --location-map-visitor-inline-size: 48px;
  --location-map-visitor-block-size: 66px;
  --location-map-visitor-text-size: 20px;
  --location-map-small-font-size: 12px;
  --location-map-label-font-size: 17px;
  --location-map-city-font-size: 24px;
  --location-map-avatar-border-radius: 50%;
  --location-map-connection-width: 8px;
  --location-map-connection-outline-width: 11px;
  --location-map-connection-dot-length: 0.3px;
  --location-map-connection-gap: 16px;
  --location-map-grid-opacity: 0.1;
  --location-map-grid-dasharray: 3 8;
  --location-map-land-border-opacity: 0.3;
  --location-map-halo-opacity: 0.2;
  --location-map-land-color: hsl(40 23% 97%);
  --location-map-park-color: hsl(99 25% 87%);
  --location-map-wood-color: hsl(96 24% 84%);
  --location-map-building-color: hsl(280 9% 86%);
  --location-map-water-color: hsl(268 40% 85%);
  --location-map-waterway-color: hsl(267 36% 74%);
  --location-map-boundary-color: hsl(268 27% 67%);
  --location-map-land-label-color: var(--global-body-color);
  --location-map-connection-outline-color: var(--location-map-land-color);

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  inline-size: calc(100% + (2 * var(--card-space, 0px)));
  min-inline-size: 0;
  margin: 0 0 var(--global-space-fixed-5);
  margin-inline: calc(var(--card-space, 0px) * -1);
  overflow: hidden;

  &:focus-visible {
    outline: var(--global-border-width-2) solid var(--global-accent-color);
    outline-offset: var(--global-focus-outline-offset);
  }
}

[data-theme="dark"] .location-map {
  --location-map-land-color: hsl(240 7% 14%);
  --location-map-park-color: hsl(153 20% 19%);
  --location-map-wood-color: hsl(153 23% 16%);
  --location-map-building-color: hsl(251 10% 23%);
  --location-map-water-color: hsl(260 26% 23%);
  --location-map-waterway-color: hsl(267 24% 43%);
  --location-map-boundary-color: hsl(268 25% 55%);
  --location-map-connection-outline-color: var(--global-background-color);
}

.location-map__viewport {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  position: relative;
  inline-size: 100%;
  aspect-ratio: var(--location-map-aspect-ratio);
  min-inline-size: 0;
  min-block-size: var(--location-map-min-block-size);
}

.location-map__connection-motion {
  position: absolute;
  inset: 0;
  z-index: 1;
  inline-size: 100%;
  block-size: 100%;
  overflow: visible;
  pointer-events: none;
}

.location-map__connection-motion-path {
  fill: none;
  stroke: none;
}

.location-map__connection-motion-dot {
  display: none;
  fill: var(--global-content-background-color);
  stroke: var(--global-accent-color);
  stroke-width: 2;
  offset-path: url("#location-map-connection-motion-path");
  offset-rotate: 0deg;
}

.location-map .location-map__canvas {
  position: absolute;
  inset: 0;
  opacity: 0;
  pointer-events: none;
}

.location-map--interactive {
  .location-map__canvas {
    opacity: 1;
    pointer-events: auto;
  }

  .location-map__illustration {
    visibility: hidden;
  }
}

.location-map__marker-template {
  display: none;
}

.location-map__marker {
  display: grid;
  place-items: start center;
  inline-size: var(--location-map-marker-inline-size);
  block-size: var(--location-map-marker-block-size);
  pointer-events: none;
}

.location-map__marker-shape {
  display: block;
  grid-area: 1 / 1;
  inline-size: 100%;
  block-size: 100%;
  fill: var(--global-accent-color);
}

.location-map__portrait {
  grid-area: 1 / 1;
  margin-block-start: var(--location-map-avatar-inset);
}

.location-map__avatar {
  display: block;
  inline-size: var(--location-map-avatar-size);
  block-size: var(--location-map-avatar-size);
  border-radius: var(--location-map-avatar-border-radius);
  object-fit: cover;
}

.location-map__notice {
  @include visually-hidden.visually-hidden();
}

.location-map__visitor {
  display: grid;
  inline-size: var(--location-map-visitor-inline-size);
  block-size: var(--location-map-visitor-block-size);
  pointer-events: none;
}

.location-map__visitor-face {
  fill: var(--global-content-background-color);
}

.location-map__visitor-text {
  fill: var(--global-accent-color);
  font-size: var(--location-map-visitor-text-size);
  font-weight: var(--global-font-weight-bold);
}

.location-map__visitor-label {
  position: absolute;
  inset-block-end: calc(100% + var(--global-space-fixed-2));
  inset-inline-start: 50%;
  transform: translateX(-50%);
  padding: var(--global-space-fixed-1) var(--global-space-fixed-2);
  border: var(--global-border-width-1) solid var(--global-accent-color);
  border-radius: var(--global-border-radius-1);
  corner-shape: squircle;
  background: var(--global-content-background-color);
  color: var(--global-body-color);
  font-size: var(--location-map-small-font-size);
  white-space: nowrap;
}

.location-map__illustration {
  display: block;
  grid-area: 1 / 1;
  inline-size: 100%;
  block-size: 100%;
  min-inline-size: 0;
  background: var(--location-map-water-color);
}

.location-map__grid {
  fill: none;
  stroke: var(--global-accent-color);
  stroke-opacity: var(--location-map-grid-opacity);
  stroke-dasharray: var(--location-map-grid-dasharray);
}

.location-map__land {
  fill: var(--location-map-land-color);
  stroke: var(--global-accent-color);
  stroke-opacity: var(--location-map-land-border-opacity);
  stroke-linejoin: round;
}

.location-map__labels {
  fill: var(--location-map-land-label-color);
  font-size: var(--location-map-label-font-size);
}

.location-map__sea-label {
  fill: var(--global-body-color);
  font-style: italic;
}

.location-map__pin {
  fill: var(--global-accent-color);
}

.location-map__halo {
  fill-opacity: var(--location-map-halo-opacity);
}

.location-map__city {
  fill: var(--location-map-land-label-color);
  font-size: var(--location-map-city-font-size);
  font-weight: var(--global-font-weight-bold);
}

.location-map__caption {
  margin-inline: var(--card-space, var(--global-space-fixed-4));
}

@media (forced-colors: active) {
  .location-map__connection-motion-dot {
    display: none;
  }

  .location-map__illustration,
  .location-map__land {
    fill: Canvas;
    background: Canvas;
  }

  .location-map__labels,
  .location-map__city,
  .location-map__sea-label {
    fill: CanvasText;
  }

  .location-map__grid {
    stroke: none;
  }

  .location-map__marker-shape,
  .location-map__pin {
    fill: CanvasText;
  }

  .location-map__visitor-face {
    fill: Canvas;
  }

  .location-map__visitor-text {
    fill: CanvasText;
  }

  .location-map__land {
    stroke: CanvasText;
    stroke-opacity: 1;
  }

  .location-map__visitor-label {
    border-color: CanvasText;
    background: Canvas;
    color: CanvasText;
  }

  .location-map .maplibregl-ctrl-group,
  .location-map .maplibregl-ctrl-attrib {
    border: var(--global-border-width-1) solid ButtonText;
    background: ButtonFace;
    color: ButtonText;
  }

  .location-map:focus-visible,
  .location-map :focus-visible {
    outline: var(--global-border-width-2) solid Highlight;
    outline-offset: var(--global-border-width-2);
  }
}

@media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
  @supports (offset-path: url("#location-map-connection-motion-path")) {
    .location-map__connection-motion--active
      .location-map__connection-motion-dot {
      display: block;
      animation: location-map-connection-motion 1800ms ease-in-out both;
    }

    @keyframes location-map-connection-motion {
      0% {
        offset-distance: 0%;
        opacity: 0;
      }

      12%,
      82% {
        opacity: 1;
      }

      100% {
        offset-distance: 100%;
        opacity: 0;
      }
    }
  }
}
</style>
