/**
 * WebRTC ICE Configuration Service
 * Provides STUN/TURN server configuration with fallback mechanisms,
 * runtime overrides, and diagnostic candidate classification.
 */

export const DEFAULT_STUN_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.services.mozilla.com' }
];

const ICE_CONFIG_STORAGE_KEY = 'peerstudy_ice_config';

/**
 * Get the active RTCConfiguration
 */
export function getRTCConfiguration() {
  const customConfig = getStoredCustomICEConfig();
  if (customConfig && customConfig.iceServers && customConfig.iceServers.length > 0) {
    return {
      iceServers: customConfig.iceServers,
      iceCandidatePoolSize: 10,
    };
  }

  // Check Vite environment variables (without committing secrets)
  const envTurnUrl = import.meta.env.VITE_TURN_SERVER;
  const envTurnUser = import.meta.env.VITE_TURN_USERNAME;
  const envTurnPass = import.meta.env.VITE_TURN_CREDENTIAL;

  const iceServers = [...DEFAULT_STUN_SERVERS];

  if (envTurnUrl) {
    iceServers.push({
      urls: envTurnUrl,
      username: envTurnUser || undefined,
      credential: envTurnPass || undefined,
    });
  }

  return {
    iceServers,
    iceCandidatePoolSize: 10,
  };
}

/**
 * Retrieve user-defined custom ICE servers from localStorage
 */
export function getStoredCustomICEConfig() {
  try {
    const raw = localStorage.getItem(ICE_CONFIG_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn('Failed to parse custom ICE config:', err);
    return null;
  }
}

/**
 * Save user-defined custom ICE servers to localStorage
 */
export function saveCustomICEConfig(config) {
  try {
    if (!config) {
      localStorage.removeItem(ICE_CONFIG_STORAGE_KEY);
    } else {
      localStorage.setItem(ICE_CONFIG_STORAGE_KEY, JSON.stringify(config));
    }
  } catch (err) {
    console.error('Failed to save custom ICE config:', err);
  }
}

/**
 * Determine candidate type from an RTCIceCandidate or SDP line
 * Returns: 'host' (direct LAN), 'srflx' (STUN reflexive NAT), 'prflx' (peer reflexive), 'relay' (TURN relay)
 */
export function parseCandidateType(candidateStr) {
  if (!candidateStr) return 'unknown';
  if (typeof candidateStr === 'object' && candidateStr.type) {
    return candidateStr.type;
  }
  const str = typeof candidateStr === 'string' ? candidateStr : candidateStr.candidate || '';
  const match = str.match(/typ\s+(host|srflx|prflx|relay)/i);
  return match ? match[1].toLowerCase() : 'unknown';
}

/**
 * Explain the connectivity type transparently for users and UI
 */
export function getConnectivityExplanation(candidateType) {
  switch (candidateType) {
    case 'host':
      return {
        mode: 'Direct Local (LAN)',
        isRelayed: false,
        description: 'Direct high-speed connection between devices on the same local network.',
        color: 'text-emerald-600 bg-emerald-50 border-emerald-200'
      };
    case 'srflx':
      return {
        mode: 'Direct P2P via STUN',
        isRelayed: false,
        description: 'Direct peer-to-peer connection traversing NAT/firewalls using STUN hole punching.',
        color: 'text-indigo-600 bg-indigo-50 border-indigo-200'
      };
    case 'relay':
      return {
        mode: 'Relayed via TURN',
        isRelayed: true,
        description: 'Encrypted traffic relayed through a TURN server because symmetric NAT blocked direct hole punching.',
        color: 'text-amber-600 bg-amber-50 border-amber-200'
      };
    default:
      return {
        mode: 'Peer-to-Peer',
        isRelayed: false,
        description: 'WebRTC RTCPeerConnection active.',
        color: 'text-slate-600 bg-slate-50 border-slate-200'
      };
  }
}
