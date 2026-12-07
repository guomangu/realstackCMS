export const normalizeFederatedFeedNode = (node={}) => ({...node,type:'ui.federated_feed',props:{...(node.props||{}),limit:Math.max(1,Number(node.props?.limit)||10)}})
export const normalizeFederatedItems = (items=[]) => items.filter(x=>x&&typeof x.externalId==='string').map(x=>({...x,externalId:x.externalId.trim()}))
