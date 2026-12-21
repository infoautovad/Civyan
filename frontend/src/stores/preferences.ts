import { defineStore } from 'pinia'
import { readTheme, writeTheme } from '../preferences'

export const usePreferencesStore = defineStore('preferences', {
  state: () => ({ theme: readTheme() }),
  actions: {
    toggleTheme() {
      this.theme = this.theme === 'dark' ? 'light' : 'dark'
      writeTheme(this.theme)
    },
  },
})
