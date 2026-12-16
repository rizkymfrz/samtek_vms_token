import assert from "node:assert/strict";
import { test } from "node:test";
import ExcelJS from "exceljs";
import { statsOf } from "../../features/alerts/lib/alert-stats.ts";
import { buildAlertsWorkbook } from "../../features/alerts/lib/build-xlsx.ts";
import {
  alertWindow,
  DEFAULT_FILTERS,
  matchAlerts,
} from "../../features/alerts/lib/filter-alerts.ts";

const report = (list) => ({
  stats: statsOf(list),
  since: 0,
  until: null,
  note: "",
});

const headerRowOf = (sheet) => {
  let found = 0;
  sheet.eachRow((line, index) => {
    if (!found && line.values.includes("Time")) found = index;
  });
  return found;
};

const row = (id, at, risk, title, camera) => ({
  id,
  at,
  time: "",
  date: "",
  title,
  description: "desc",
  risk,
  camera,
  analyticId: "a",
  kind: "k",
  analytic: "A",
  object: "Person",
  score: 0.5,
  perimeter: "None",
  trackId: 3,
  frame: "—",
  imagePath: "",
  imageUrl: null,
  plateUrl: null,
  clip: null,
  details: [{ label: "Stay seconds", value: "12" }],
});

const rows = [
  row("1:a", Date.UTC(2026, 0, 1, 3), "high", "Fire", "Gate"),
  row("1:b", Date.UTC(2026, 0, 1, 4), "medium", "PPE", "Gate"),
  row("1:c", Date.UTC(2026, 0, 1, 5), "high", "Fire", "Lobby"),
];

const open = { risk: "all", title: "all", camera: "all", query: "" };

test("matchAlerts applies the window and every filter", () => {
  const since = Date.UTC(2026, 0, 1, 3, 30);
  assert.equal(matchAlerts(rows, { ...open, since, until: null }).length, 2);
  assert.deepEqual(
    matchAlerts(rows, {
      ...open,
      risk: "high",
      camera: "Gate",
      since: 0,
      until: null,
    }).map((r) => r.id),
    ["1:a"],
  );
  assert.equal(
    matchAlerts(rows, { ...open, query: "lobby", since: 0, until: null })
      .length,
    1,
  );
});

test("a custom range starts and ends at the chosen hour and minute", () => {
  const custom = {
    ...DEFAULT_FILTERS,
    range: "custom",
    from: "2026-01-01",
    to: "2026-01-02",
  };
  const now = new Date(2026, 5, 1).getTime();
  assert.deepEqual(alertWindow(custom, now), {
    since: new Date(2026, 0, 1, 0, 0).getTime(),
    until: new Date(2026, 0, 3, 0, 0).getTime(),
  });
  assert.deepEqual(
    alertWindow({ ...custom, fromTime: "08:15", toTime: "17:30" }, now),
    {
      since: new Date(2026, 0, 1, 8, 15).getTime(),
      until: new Date(2026, 0, 2, 17, 31).getTime(),
    },
  );
});

test("buildAlertsWorkbook writes one sheet with a row per alarm", async () => {
  const chunks = [];
  for await (const chunk of await buildAlertsWorkbook(rows, report(rows), 0)) {
    chunks.push(chunk);
  }
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.concat(chunks));
  assert.deepEqual(
    workbook.worksheets.map((sheet) => sheet.name),
    ["Alarms"],
  );
  const sheet = workbook.getWorksheet("Alarms");
  const head = headerRowOf(sheet);
  assert.ok(head > 1);
  assert.equal(sheet.rowCount, head + 3);
  assert.equal(sheet.getRow(head + 1).getCell(2).value, "Gate");
  const time = sheet.getRow(head + 1).getCell(1).value;
  assert.equal(time.toISOString(), "2026-01-01T10:00:00.000Z");
  assert.equal(sheet.getRow(head + 1).getCell(10).value, "Stay seconds: 12");
});

test("buildAlertsPdf renders a PDF with every alarm", async () => {
  const { buildAlertsPdf } =
    await import("../../features/alerts/lib/build-pdf.ts");
  const buffer = await buildAlertsPdf(
    rows,
    Date.UTC(2026, 0, 2),
    new Map(),
    report(rows),
  );
  assert.equal(buffer.subarray(0, 5).toString(), "%PDF-");
  assert.ok(buffer.length > 1000);
});

const frame = async () =>
  (
    await (
      await import("sharp")
    )
      .default({
        create: {
          width: 1920,
          height: 1080,
          channels: 3,
          background: { r: 30, g: 90, b: 160 },
        },
      })
      .jpeg()
      .toBuffer()
  ).buffer;

test("loadSnapshots shrinks images and skips failures", async () => {
  const { loadSnapshots } =
    await import("../../features/alerts/lib/load-snapshots.ts");
  const image = await frame();
  const withImage = rows.map((item) => ({ ...item, imageUrl: "/x" }));
  const edge = { id: "1", name: "Edge" };
  const snapshots = await loadSnapshots(
    [...withImage, row("2:z", 0, "high", "Fire", "Gate")],
    new Map([["1", edge]]),
    async (_edge, path) => {
      if (path.endsWith("/b/image")) throw new Error("gone");
      return image;
    },
  );
  assert.deepEqual([...snapshots.keys()].sort(), ["1:a", "1:c"]);
  assert.ok(snapshots.get("1:a").scene.startsWith("data:image/jpeg;base64,"));
  assert.ok(snapshots.get("1:a").scene.length < 20_000);
});

test("buildAlertsPdf embeds the snapshots it is given", async () => {
  const { buildAlertsPdf } =
    await import("../../features/alerts/lib/build-pdf.ts");
  const { loadSnapshots } =
    await import("../../features/alerts/lib/load-snapshots.ts");
  const image = await frame();
  const withImage = rows.map((item) => ({ ...item, imageUrl: "/x" }));
  const snapshots = await loadSnapshots(
    withImage,
    new Map([["1", { id: "1", name: "Edge" }]]),
    async () => image,
  );
  const plain = await buildAlertsPdf(rows, 0, new Map(), report(rows));
  const rich = await buildAlertsPdf(withImage, 0, snapshots, report(withImage));
  assert.equal(rich.subarray(0, 5).toString(), "%PDF-");
  assert.ok(rich.length > plain.length);
});

const detailed = [
  {
    ...row("1:p", Date.UTC(2026, 0, 1, 3), "high", "Speed violation", "Gate"),
    kind: "speed_violation",
    plateUrl: "/p",
    details: [
      { label: "Plate number", value: "B 1234 XY" },
      { label: "Speed", value: "72" },
    ],
  },
  {
    ...row("1:q", Date.UTC(2026, 0, 1, 4), "high", "Speed violation", "Lobby"),
    kind: "speed_violation",
    details: [
      { label: "Plate number", value: "-" },
      { label: "Lane", value: "007" },
    ],
  },
  {
    ...row("1:r", Date.UTC(2026, 0, 1, 5), "medium", "Summary", "Gate"),
    kind: "other",
    details: [],
  },
  {
    ...row("1:s", Date.UTC(2026, 0, 1, 6), "medium", "Summary", "Gate"),
    kind: "ppe_missing",
    details: [{ label: "Missing items", value: "helmet, vest" }],
  },
];

test("loadSnapshots also fetches the plate crop", async () => {
  const { loadSnapshots } =
    await import("../../features/alerts/lib/load-snapshots.ts");
  const image = await frame();
  const paths = [];
  const snapshots = await loadSnapshots(
    [{ ...detailed[0], imageUrl: "/x" }],
    new Map([["1", { id: "1", name: "Edge" }]]),
    async (_edge, path) => {
      paths.push(path);
      return image;
    },
  );
  assert.deepEqual(paths.sort(), ["/v1/alarms/p/image", "/v1/alarms/p/plate"]);
  const { scene, plate } = snapshots.get("1:p");
  assert.ok(scene && plate);
});

test("buildAlertsWorkbook styles cells with the theme tokens", async () => {
  const { EXPORT_THEME } = await import("../../config/export-theme.ts");
  const chunks = [];
  for await (const chunk of await buildAlertsWorkbook(rows, report(rows), 0)) {
    chunks.push(chunk);
  }
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.concat(chunks));
  const sheet = workbook.getWorksheet("Alarms");
  const argb = (hex) => `FF${hex.slice(1).toUpperCase()}`;
  assert.equal(
    sheet.getRow(headerRowOf(sheet)).getCell(1).fill.fgColor.argb,
    argb(EXPORT_THEME.primary),
  );
  const head = headerRowOf(sheet);
  const high = sheet.getRow(head + 1).getCell(4);
  assert.equal(high.value, "High");
  assert.equal(high.fill.fgColor.argb, argb(EXPORT_THEME.badgeDestructive));
  assert.equal(high.font.color.argb, argb(EXPORT_THEME.badgeDestructiveText));
  const medium = sheet.getRow(head + 2).getCell(4);
  assert.equal(medium.fill.fgColor.argb, argb(EXPORT_THEME.badgeSecondary));
  assert.equal(
    workbook.getWorksheet("Alarms").properties.tabColor.argb,
    argb(EXPORT_THEME.primary),
  );
});

test("alertColumns adds Plate number only when an alarm has a plate", async () => {
  const { alertColumns } =
    await import("../../features/alerts/lib/export-columns.ts");
  const headers = (list) => alertColumns(list).map((column) => column.header);
  assert.ok(!headers(rows).includes("Plate number"));
  assert.ok(headers(detailed).includes("Plate number"));
  assert.ok(headers([detailed[1]]).includes("Plate number"));
});

test("chunkRows splits rows into parts and keeps the order", async () => {
  const { chunkRows } = await import("../../features/alerts/lib/chunk-rows.ts");
  assert.deepEqual(chunkRows([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.deepEqual(chunkRows([1, 2], 2), [[1, 2]]);
  assert.deepEqual(chunkRows([], 2), []);
});

test("PDF parts are zipped with a pdf extension", async () => {
  const { Readable } = await import("node:stream");
  const { unzipSync } = await import("fflate");
  const { buildAlertsPdf } =
    await import("../../features/alerts/lib/build-pdf.ts");
  const { chunkRows } = await import("../../features/alerts/lib/chunk-rows.ts");
  const { zipChunks } =
    await import("../../features/recording-export/lib/zip-stream.ts");
  const parts = chunkRows(rows, 2);
  const chunks = [];
  for await (const chunk of zipChunks(
    parts.map((part, index) => ({
      name: `alarms_part-${index + 1}-of-${parts.length}`,
      open: async () =>
        Readable.from([
          new Uint8Array(
            await buildAlertsPdf(part, 0, new Map(), report(rows)),
          ),
        ]),
    })),
    "pdf",
  )) {
    chunks.push(chunk);
  }
  const files = unzipSync(new Uint8Array(Buffer.concat(chunks)));
  assert.deepEqual(Object.keys(files).sort(), [
    "alarms_part-1-of-2.pdf",
    "alarms_part-2-of-2.pdf",
  ]);
  for (const bytes of Object.values(files)) {
    assert.equal(Buffer.from(bytes).subarray(0, 5).toString(), "%PDF-");
  }
});

test("every PDF icon renders to an svg with its drawing elements", async () => {
  const { ICONS, iconSvg } =
    await import("../../features/alerts/lib/icon-svg.ts");
  for (const name of Object.keys(ICONS)) {
    const svg = iconSvg(name, "#123456");
    assert.ok(svg.startsWith("<svg "), name);
    assert.ok(svg.includes('stroke="#123456"'), name);
    assert.ok(/<(path|circle|rect|line|polyline|ellipse)/.test(svg), name);
    assert.ok(!svg.includes("key="), name);
  }
});

test("buildTimeline buckets alarms by hour, then by day for long ranges", async () => {
  const { buildTimeline } =
    await import("../../features/alerts/lib/alert-stats.ts");
  const at = (hour, minute = 0, day = 1) =>
    Date.UTC(2026, 0, day, hour, minute);
  const hourly = buildTimeline([
    row("a", at(3, 10), "high", "Fire", "Gate"),
    row("b", at(3, 50), "medium", "PPE", "Gate"),
    row("c", at(5, 5), "medium", "PPE", "Lobby"),
  ]);
  assert.equal(hourly.size, 3_600_000);
  assert.equal(hourly.buckets.length, 3);
  assert.deepEqual(hourly.buckets[0], { high: 1, other: 1 });
  assert.deepEqual(hourly.buckets[1], { high: 0, other: 0 });
  assert.equal(hourly.max, 2);
  assert.equal(hourly.labels.length, 3);
  const daily = buildTimeline([
    row("a", at(3, 0, 1), "high", "Fire", "Gate"),
    row("b", Date.UTC(2026, 4, 1, 3), "medium", "PPE", "Gate"),
  ]);
  assert.ok(daily.buckets.length <= 48);
  assert.ok(daily.size >= 86_400_000);
  assert.deepEqual(buildTimeline([]).buckets, []);
});

test("statsOf counts totals, tops and the peak hour in Jakarta time", async () => {
  const { statsOf, summaryText, topCounts } =
    await import("../../features/alerts/lib/alert-stats.ts");
  const list = [
    row("a", Date.UTC(2026, 0, 1, 3, 10), "high", "Fire", "Gate"),
    row("b", Date.UTC(2026, 0, 1, 3, 40), "medium", "PPE", "Gate"),
    row("c", Date.UTC(2026, 0, 1, 8, 0), "medium", "PPE", "Lobby"),
  ];
  const stats = statsOf(list);
  assert.equal(stats.total, 3);
  assert.equal(stats.high, 1);
  assert.equal(stats.medium, 2);
  assert.deepEqual(stats.peak, { label: "10:00", count: 2 });
  assert.deepEqual(stats.topTypes[0], { name: "PPE", count: 2 });
  assert.deepEqual(stats.topCameras[0], { name: "Gate", count: 2 });
  assert.equal(topCounts(list, (item) => item.title, 1).length, 1);
  assert.equal(statsOf([]).peak, null);
  assert.equal(
    summaryText(Date.UTC(2026, 0, 1), null, Date.UTC(2026, 11, 16, 6, 8, 21)),
    "This report covers 01 Jan 2026 07:00:00 – 16 Dec 2026 13:08:21.",
  );
  assert.equal(
    summaryText(Date.UTC(2026, 0, 1), Date.UTC(2026, 0, 2), 0),
    "This report covers 01 Jan 2026 07:00:00 – 02 Jan 2026 07:00:00.",
  );
});

test("the Excel sheet shows None for a missing track and the plate only when present", async () => {
  const chunks = [];
  const list = [
    { ...row("1:z", Date.UTC(2026, 0, 1), "high", "Fire", "Gate"), trackId: 0 },
    row("1:y", Date.UTC(2026, 0, 2), "medium", "PPE", "Gate"),
  ];
  for await (const chunk of await buildAlertsWorkbook(list, report(list), 0))
    chunks.push(chunk);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.concat(chunks));
  const sheet = workbook.getWorksheet("Alarms");
  const head = headerRowOf(sheet);
  const headers = sheet.getRow(head).values.slice(1);
  const track = headers.indexOf("Track ID") + 1;
  assert.equal(sheet.getRow(head + 1).getCell(track).value, "None");
  assert.equal(sheet.getRow(head + 2).getCell(track).value, 3);
  assert.ok(!headers.includes("Plate number"));
});

test("buildAlertsPdf renders a part footer for a split export", async () => {
  const { buildAlertsPdf } =
    await import("../../features/alerts/lib/build-pdf.ts");
  const buffer = await buildAlertsPdf(rows, 0, new Map(), {
    ...report(rows),
    part: { index: 2, total: 3 },
  });
  assert.equal(buffer.subarray(0, 5).toString(), "%PDF-");
});

test("the Excel sheet starts with the SAMTEK header and the note, and prints on one page wide", async () => {
  const chunks = [];
  const withNote = {
    ...report(rows),
    note: "Please review the alarms in this report.",
  };
  for await (const chunk of await buildAlertsWorkbook(rows, withNote, 0)) {
    chunks.push(chunk);
  }
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.concat(chunks));
  const sheet = workbook.getWorksheet("Alarms");
  assert.equal(sheet.getRow(1).getCell(1).value, "SAMTEK");
  assert.equal(sheet.getRow(2).getCell(1).value, withNote.note);
  assert.ok(
    String(sheet.getRow(3).getCell(1).value).startsWith("This report covers "),
  );
  assert.equal(headerRowOf(sheet), 5);
  assert.equal(sheet.views[0].ySplit, 5);
  assert.equal(sheet.pageSetup.orientation, "landscape");
  assert.equal(sheet.pageSetup.fitToWidth, 1);
  assert.equal(sheet.pageSetup.fitToHeight, 0);
  assert.equal(sheet.pageSetup.printTitlesRow, "5:5");
  const noNote = [];
  for await (const chunk of await buildAlertsWorkbook(rows, report(rows), 0)) {
    noNote.push(chunk);
  }
  const plain = new ExcelJS.Workbook();
  await plain.xlsx.load(Buffer.concat(noNote));
  const plainSheet = plain.getWorksheet("Alarms");
  assert.equal(headerRowOf(plainSheet), 4);
  assert.equal(plainSheet.views[0].ySplit, 4);
  assert.equal(plainSheet.pageSetup.printTitlesRow, "4:4");
});

test("the Excel sheet embeds the logo, the snapshots and the plate crops", async () => {
  const { loadSnapshots } =
    await import("../../features/alerts/lib/load-snapshots.ts");
  const image = await frame();
  const list = [
    { ...detailed[0], imageUrl: "/x" },
    {
      ...row("1:w", Date.UTC(2026, 0, 3), "medium", "PPE", "Gate"),
      imageUrl: "/x",
    },
  ];
  const snapshots = await loadSnapshots(
    list,
    new Map([["1", { id: "1", name: "Edge" }]]),
    async () => image,
  );
  const chunks = [];
  for await (const chunk of await buildAlertsWorkbook(
    list,
    report(list),
    0,
    snapshots,
  )) {
    chunks.push(chunk);
  }
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.concat(chunks));
  const sheet = workbook.getWorksheet("Alarms");
  const head = headerRowOf(sheet);
  assert.equal(sheet.getImages().length, 1 + 2 + 1);
  const headers = sheet.getRow(head).values.slice(1);
  assert.deepEqual(headers.slice(0, 3), ["Snapshot", "Plate image", "Time"]);
  assert.equal(sheet.getRow(head + 1).height, 64);
  const plain = [];
  for await (const chunk of await buildAlertsWorkbook(list, report(list), 0)) {
    plain.push(chunk);
  }
  const bare = new ExcelJS.Workbook();
  await bare.xlsx.load(Buffer.concat(plain));
  const bareSheet = bare.getWorksheet("Alarms");
  assert.equal(bareSheet.getImages().length, 0);
  assert.ok(
    !bareSheet.getRow(headerRowOf(bareSheet)).values.includes("Snapshot"),
  );
});

test("the Excel file carries the generation time, the document properties and clean columns", async () => {
  const generatedAt = Date.UTC(2026, 11, 16, 4, 17, 50);
  const list = [
    {
      ...row("1:a", Date.UTC(2026, 0, 1), "high", "Speed violation", "Gate"),
      description: "Speed violation",
      details: [
        { label: "Plate number", value: "B 1234 XY" },
        { label: "Speed", value: "72" },
      ],
    },
    row("1:b", Date.UTC(2026, 0, 2), "medium", "PPE", "Gate"),
  ];
  for (const isRich of [false, true]) {
    const chunks = [];
    for await (const chunk of await buildAlertsWorkbook(
      list,
      report(list),
      generatedAt,
      isRich ? new Map() : undefined,
    )) {
      chunks.push(chunk);
    }
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(Buffer.concat(chunks));
    assert.equal(workbook.creator, "SAMTEK");
    assert.equal(workbook.title, "SAMTEK alarm report");
    assert.equal(workbook.created.toISOString(), "2026-12-16T04:17:50.000Z");
    const sheet = workbook.getWorksheet("Alarms");
    assert.ok(
      String(sheet.getRow(2).getCell(1).value).endsWith(
        "– 16 Dec 2026 11:17:50.",
      ),
    );
    assert.ok(
      sheet.headerFooter.oddFooter.includes("Generated 16 Dec 2026 11:17:50"),
    );
    const head = headerRowOf(sheet);
    const headers = sheet.getRow(head).values.slice(1);
    const cellOf = (line, header) =>
      sheet.getRow(line).getCell(headers.indexOf(header) + 1).value;
    assert.ok(!cellOf(head + 1, "Description"));
    assert.equal(cellOf(head + 2, "Description"), "desc");
    assert.equal(cellOf(head + 1, "Plate number"), "B 1234 XY");
    assert.equal(cellOf(head + 1, "Details"), "Speed: 72");
  }
});

test("the Excel sheet has no image columns and compact rows when no image was loaded", async () => {
  const chunks = [];
  for await (const chunk of await buildAlertsWorkbook(
    rows,
    report(rows),
    0,
    new Map(),
  )) {
    chunks.push(chunk);
  }
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.concat(chunks));
  const sheet = workbook.getWorksheet("Alarms");
  const head = headerRowOf(sheet);
  const headers = sheet.getRow(head).values.slice(1);
  assert.ok(!headers.includes("Snapshot"));
  assert.ok(!headers.includes("Plate image"));
  assert.equal(headers[0], "Time");
  assert.ok(!sheet.getRow(head + 1).height);
});

test("every cell of the Excel table has a border on all four sides", async () => {
  const { EXPORT_THEME } = await import("../../config/export-theme.ts");
  const chunks = [];
  for await (const chunk of await buildAlertsWorkbook(rows, report(rows), 0)) {
    chunks.push(chunk);
  }
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.concat(chunks));
  const sheet = workbook.getWorksheet("Alarms");
  const head = headerRowOf(sheet);
  const color = `FF${EXPORT_THEME.border.slice(1).toUpperCase()}`;
  for (const line of [head, head + 1, head + 3]) {
    sheet.getRow(line).eachCell((cell) => {
      for (const side of ["top", "left", "bottom", "right"]) {
        assert.equal(cell.border[side].style, "thin", `${line} ${side}`);
        assert.equal(cell.border[side].color.argb, color);
      }
    });
  }
});

test("the rows between the title and the table carry no border", async () => {
  const chunks = [];
  const withNote = { ...report(rows), note: "Please review." };
  for await (const chunk of await buildAlertsWorkbook(rows, withNote, 0)) {
    chunks.push(chunk);
  }
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.concat(chunks));
  const sheet = workbook.getWorksheet("Alarms");
  const head = headerRowOf(sheet);
  for (const line of [2, 3, head - 1]) {
    sheet.getRow(line).eachCell({ includeEmpty: true }, (cell) => {
      const border = cell.border ?? {};
      for (const side of ["top", "left", "bottom", "right"]) {
        assert.ok(!border[side], `row ${line} column ${cell.col} ${side}`);
      }
    });
  }
  assert.equal(sheet.getRow(2).getCell(1).alignment.vertical, "middle");
});

test("imageSlots decides which image or placeholder each alarm gets", async () => {
  const { imageSlots } =
    await import("../../features/alerts/lib/image-slots.ts");
  const plain = row("1:a", 0, "medium", "PPE", "Gate");
  const withPlate = {
    ...plain,
    details: [{ label: "Plate number", value: "B 1234 XY" }],
  };
  const unread = {
    ...plain,
    details: [{ label: "Plate number", value: "-" }],
  };
  assert.deepEqual(imageSlots(plain, { scene: "s" }), ["scene"]);
  assert.deepEqual(imageSlots(plain, undefined), ["no-snapshot"]);
  assert.deepEqual(imageSlots(plain, {}), ["no-snapshot"]);
  assert.deepEqual(imageSlots(withPlate, { scene: "s", plate: "p" }), [
    "scene",
    "plate",
  ]);
  assert.deepEqual(imageSlots(withPlate, { scene: "s" }), [
    "scene",
    "no-plate",
  ]);
  assert.deepEqual(imageSlots(unread, { scene: "s" }), ["scene", "no-plate"]);
  assert.deepEqual(imageSlots(unread, undefined), ["no-snapshot", "no-plate"]);
  assert.deepEqual(imageSlots(withPlate, { plate: "p" }), ["plate"]);
});

test("snapshots keep their detail: 480 px wide, never enlarged, sharp plate text", async () => {
  const sharp = (await import("sharp")).default;
  const { loadSnapshots } =
    await import("../../features/alerts/lib/load-snapshots.ts");
  const bytes = async (width, height) =>
    (
      await sharp({
        create: {
          width,
          height,
          channels: 3,
          background: { r: 200, g: 200, b: 200 },
        },
      })
        .jpeg()
        .toBuffer()
    ).buffer;
  const sizeOf = async (uri) =>
    sharp(Buffer.from(uri.slice(uri.indexOf(",") + 1), "base64")).metadata();
  const big = await bytes(1920, 1080);
  const small = await bytes(160, 48);
  const item = {
    ...row("1:p", 0, "high", "Fire", "Gate"),
    imageUrl: "/x",
    plateUrl: "/p",
  };
  const snapshots = await loadSnapshots(
    [item],
    new Map([["1", { id: "1", name: "Edge" }]]),
    async (_edge, path) => (path.endsWith("/image") ? big : small),
  );
  const scene = await sizeOf(snapshots.get("1:p").scene);
  assert.deepEqual([scene.width, scene.height], [480, 270]);
  const plate = await sizeOf(snapshots.get("1:p").plate);
  assert.deepEqual([plate.width, plate.height], [160, 48]);
  assert.equal(plate.chromaSubsampling, "4:4:4");
});
