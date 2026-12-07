export const normalizeSecureVaultNode=(n={})=>({...n,type:'ui.secure_vault',props:{...(n.props||{})}})
export const buildVaultAccessPayload=(passcode)=>({passcode:String(passcode||'')})
