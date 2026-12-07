export const visibleWizardSteps=(steps,data)=>steps.filter(s=>!s.when||String(s.when.path||'').split('.').reduce((v,k)=>v?.[k],data)===s.when.value)
