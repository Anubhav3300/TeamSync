import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { initialTeamMembers } from '../data/mockData';
import { fetchTeamDirectoryFromDummyJson } from '../services/dummyJsonService';

const loadSavedTeam = () => {
  try {
    const saved = localStorage.getItem('teamsync_global_team');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    return initialTeamMembers;
  }
  return initialTeamMembers;
};

export const importTeamDirectoryFromApi = createAsyncThunk(
  'team/importDirectoryFromApi',
  async (_, { rejectWithValue }) => {
    try {
      const members = await fetchTeamDirectoryFromDummyJson();
      return members;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to sync Team Directory.');
    }
  }
);

const initialState = {
  items: loadSavedTeam(),
  importStatus: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  importError: null,
  lastAddedCount: 0
};

const teamSlice = createSlice({
  name: 'team',
  initialState,
  reducers: {
    addTeamMember: (state, action) => {
      state.items.push(action.payload);
    },
    addMultipleMembers: (state, action) => {
      state.items.push(...action.payload);
    },
    deleteTeamMember: (state, action) => {
      state.items = state.items.filter((m) => m.id !== action.payload);
    },
    setTeamMembers: (state, action) => {
      state.items = action.payload;
    },
    resetTeam: (state) => {
      state.items = initialTeamMembers;
      state.importStatus = 'idle';
      state.importError = null;
      state.lastAddedCount = 0;
    },
    clearTeam: (state) => {
      state.items = [];
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(importTeamDirectoryFromApi.pending, (state) => {
        state.importStatus = 'loading';
        state.importError = null;
      })
      .addCase(importTeamDirectoryFromApi.fulfilled, (state, action) => {
        state.importStatus = 'succeeded';
        const existingEmails = new Set(
          state.items.map((m) => String(m.email || '').toLowerCase().trim())
        );
        const existingIds = new Set(state.items.map((m) => m.id));

        const newMembers = action.payload.filter((m) => {
          const emailKey = String(m.email || '').toLowerCase().trim();
          return !existingIds.has(m.id) && !existingEmails.has(emailKey);
        });

        state.items.push(...newMembers);
        state.lastAddedCount = newMembers.length;
      })
      .addCase(importTeamDirectoryFromApi.rejected, (state, action) => {
        state.importStatus = 'failed';
        state.importError = action.payload || 'Unable to sync Team Directory.';
      });
  }
});

export const {
  addTeamMember,
  addMultipleMembers,
  deleteTeamMember,
  setTeamMembers,
  resetTeam,
  clearTeam
} = teamSlice.actions;

export const selectAllTeamMembers = (state) => state.team.items;
export const selectTeamImportStatus = (state) => ({
  status: state.team.importStatus,
  error: state.team.importError,
  lastAddedCount: state.team.lastAddedCount
});

export default teamSlice.reducer;
