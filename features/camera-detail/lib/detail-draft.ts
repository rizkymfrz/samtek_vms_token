import {
  cameraDraftSchema,
  type CameraRecord,
  type Draft,
  LOCAL_TARGET,
  toDraft,
} from "@/features/cameras";
import type { ActionRule } from "@/lib/api/action-rule";
import {
  type AnalyticParams,
  analyticParamsSchema,
} from "@/lib/api/analytic-params";
import type { CameraEvents } from "@/lib/api/camera-events";
import {
  OFF_SEARCH_INDEX,
  type SearchIndexConfig,
  searchIndexSchema,
} from "@/lib/api/search-index";
import type { SpeakerRule } from "@/lib/api/speaker-rule";
import {
  type ActionRuleDraft,
  actionRuleDraftSchema,
  toActionRuleDraft,
} from "./edit-action-rule";
import {
  type CameraEventsDraft,
  cameraEventsDraftSchema,
  toCameraEventsDraft,
} from "./edit-camera-events";
import {
  type SpeakerRuleDraft,
  speakerRuleDraftSchema,
  toSpeakerRuleDraft,
} from "./edit-speaker-rule";

export type DetailDraft = Draft & {
  analyticParams: AnalyticParams;
  searchIndex: SearchIndexConfig;
  speakerRule: SpeakerRuleDraft;
  actionRule: ActionRuleDraft;
  cameraEvents: CameraEventsDraft;
};

export const detailDraftSchema = cameraDraftSchema
  .extend({
    analyticParams: analyticParamsSchema,
    searchIndex: searchIndexSchema.refine(
      (config) => !config.isEnabled || config.labels.length > 0,
      { path: ["labels"], message: "Choose at least one label." },
    ),
    speakerRule: speakerRuleDraftSchema,
    actionRule: actionRuleDraftSchema,
    cameraEvents: cameraEventsDraftSchema,
  })
  .superRefine((draft, context) => {
    const isOnNvr =
      draft.isRecordingEnabled && draft.recording.destination !== LOCAL_TARGET;
    if (draft.cameraEvents.isOn && draft.cameraEvents.origin === "nvr") {
      if (!isOnNvr) {
        context.addIssue({
          code: "custom",
          path: ["cameraEvents", "origin"],
          message: "Record this camera on an NVR to read events through it.",
        });
      }
    }
  });

export const toDetailDraft = (
  record: CameraRecord,
  analyticParams: AnalyticParams,
  searchIndex: SearchIndexConfig | null | undefined,
  speakerRule: SpeakerRule | null | undefined,
  actionRule: ActionRule | null | undefined,
  cameraEvents: CameraEvents | null | undefined,
): DetailDraft => ({
  ...toDraft(record),
  analyticParams,
  searchIndex: searchIndex ?? OFF_SEARCH_INDEX,
  speakerRule: toSpeakerRuleDraft(speakerRule),
  actionRule: toActionRuleDraft(actionRule),
  cameraEvents: toCameraEventsDraft(cameraEvents),
});
