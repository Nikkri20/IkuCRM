import { getInviteLawyerStore, getLawyersBoardStore } from "./lawyers-store-access.js";
import { syncStateSliceValue } from "../../runtime/state-slice-utils.js";

function buildInviteLawyerLink(lawyerId) {
  return `https://invite.ikucrm.local/join/${lawyerId}`;
}

async function copyTextToClipboard(text) {
  if (!text) {
    return false;
  }

  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }

  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.style.position = "absolute";
  helper.style.left = "-9999px";
  document.body.appendChild(helper);
  helper.select();

  try {
    document.execCommand("copy");
    return true;
  } finally {
    document.body.removeChild(helper);
  }
}

function createLawyersInviteController(dependencies) {
  const { readFileAsDataUrl, buildInviteLawyerDraft } = dependencies;

  return {
    openInviteLawyerModal() {
      const inviteLawyerStore = getInviteLawyerStore(this);
      const lawyersBoardStore = getLawyersBoardStore(this);
      syncStateSliceValue(inviteLawyerStore, this, "isInviteLawyerOpen", true);
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerDraft", buildInviteLawyerDraft());
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerRegionQuery", "");
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerAvatarDraft", "");
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerGeneratedLink", "");
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerGeneratedLawyerId", "");
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerLinkCopied", false);
      syncStateSliceValue(lawyersBoardStore, this, "openLawyerRegionsMenuId", "");
      syncStateSliceValue(lawyersBoardStore, this, "openLawyerSubordinatesMenuId", "");
    },

    closeInviteLawyerModal() {
      const inviteLawyerStore = getInviteLawyerStore(this);
      syncStateSliceValue(inviteLawyerStore, this, "isInviteLawyerOpen", false);
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerDraft", buildInviteLawyerDraft());
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerRegionQuery", "");
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerAvatarDraft", "");
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerGeneratedLink", "");
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerGeneratedLawyerId", "");
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerLinkCopied", false);
    },

    toggleInviteLawyerRegional() {
      const inviteLawyerStore = getInviteLawyerStore(this);
      const nextIsRegional = !inviteLawyerStore.inviteLawyerDraft.isRegional;
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerDraft", {
        ...inviteLawyerStore.inviteLawyerDraft,
        isRegional: nextIsRegional,
        regionIdents: nextIsRegional ? [...(inviteLawyerStore.inviteLawyerDraft.regionIdents || [])] : []
      });
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerRegionQuery", "");
    },

    toggleInviteLawyerRegion(regionIdent) {
      const inviteLawyerStore = getInviteLawyerStore(this);
      const currentRegions = inviteLawyerStore.inviteLawyerDraft.regionIdents || [];
      const nextRegions = currentRegions.includes(regionIdent)
        ? currentRegions.filter((item) => item !== regionIdent)
        : [...currentRegions, regionIdent];

      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerDraft", {
        ...inviteLawyerStore.inviteLawyerDraft,
        regionIdents: nextRegions
      });
    },

    async uploadInviteLawyerAvatar(event) {
      const file = (event?.target?.files || [])[0];
      if (!file) {
        return;
      }

      try {
        syncStateSliceValue(getInviteLawyerStore(this), this, "inviteLawyerAvatarDraft", await readFileAsDataUrl(file));
      } finally {
        if (event?.target) {
          event.target.value = "";
        }
      }
    },

    clearInviteLawyerAvatar() {
      syncStateSliceValue(getInviteLawyerStore(this), this, "inviteLawyerAvatarDraft", "");
    },

    async copyInviteLawyerLink() {
      const inviteLawyerStore = getInviteLawyerStore(this);
      if (!inviteLawyerStore.inviteLawyerGeneratedLink) {
        return;
      }

      const copied = await copyTextToClipboard(inviteLawyerStore.inviteLawyerGeneratedLink);
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerLinkCopied", copied);
    },

    viewInvitedLawyerCard() {
      const inviteLawyerStore = getInviteLawyerStore(this);
      if (!inviteLawyerStore.inviteLawyerGeneratedLawyerId) {
        this.closeInviteLawyerModal();
        return;
      }

      const lawyerId = inviteLawyerStore.inviteLawyerGeneratedLawyerId;
      this.closeInviteLawyerModal();
      this.goToTab?.("lawyers");
      this.$nextTick?.(() => this.focusLawyerCard(lawyerId));
    },

    async saveInvitedLawyer() {
      if (!this.inviteLawyerCanSave) {
        return;
      }

      const inviteLawyerStore = getInviteLawyerStore(this);
      const mutation = await this.commitWorkspaceMutation?.("createLawyer", {
        draft: inviteLawyerStore.inviteLawyerDraft,
        avatarUrl: inviteLawyerStore.inviteLawyerAvatarDraft
      });
      const lawyerId = mutation?.createdLawyerId || "";

      this.goToTab?.("lawyers");
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerGeneratedLawyerId", lawyerId);
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerGeneratedLink", buildInviteLawyerLink(lawyerId));
      syncStateSliceValue(inviteLawyerStore, this, "inviteLawyerLinkCopied", false);
    }
  };
}

const lawyersInviteController = {
  createLawyersInviteController
};

export { createLawyersInviteController, lawyersInviteController };
