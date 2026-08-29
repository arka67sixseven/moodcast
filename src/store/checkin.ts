"use client";

import { create } from "zustand";

interface CheckinState {
  open: boolean;
  savedAt: number;
  openModal: () => void;
  closeModal: () => void;
  markSaved: () => void;
}

export const useCheckinStore = create<CheckinState>((set) => ({
  open: false,
  savedAt: 0,
  openModal: () => set({ open: true }),
  closeModal: () => set({ open: false }),
  markSaved: () => set({ savedAt: Date.now() }),
}));