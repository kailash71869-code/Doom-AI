export const isDemoMode = () => localStorage.getItem('demoMode') === 'true';

export const getDemoPlan = () => localStorage.getItem('demoPlan') || 'free';

export const enableDemoMode = () => {
  localStorage.setItem('demoMode', 'true');
  if (!localStorage.getItem('demoPlan')) {
    localStorage.setItem('demoPlan', 'free');
  }
  window.dispatchEvent(new Event('demo-plan-change'));
};

export const disableDemoMode = () => {
  localStorage.removeItem('demoMode');
  window.dispatchEvent(new Event('demo-plan-change'));
};

export const toggleDemoPlan = () => {
  const next = getDemoPlan() === 'premium' ? 'free' : 'premium';
  localStorage.setItem('demoPlan', next);
  window.dispatchEvent(new Event('demo-plan-change'));
  return next;
};

export const getAuthHeaders = async (getToken) => {
  if (isDemoMode()) {
    return {
      'x-demo-mode': 'true',
      'x-demo-plan': getDemoPlan(),
    };
  }
  return {
    Authorization: `Bearer ${await getToken()}`,
  };
};
