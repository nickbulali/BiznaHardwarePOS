import { contextBridge } from 'electron';
import type { DesktopApi } from './api';

const api: DesktopApi = {
  versions: {
    electron: process.versions.electron ?? 'unknown',
    chrome: process.versions.chrome ?? 'unknown',
    node: process.versions.node,
  },
};

contextBridge.exposeInMainWorld('bizna', api);
