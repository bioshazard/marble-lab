import {defineConfig} from 'vite'
export default defineConfig({
  root:'print',base:'./',publicDir:'generated',
  build:{outDir:'../dist/print',emptyOutDir:true,target:'es2022'}
})
