import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase';

export async function deleteMyCareLoopAccount() {
  const deleteAccount = httpsCallable(functions, 'deleteMyAccount');
  await deleteAccount();
}

export async function removeCareLoopFamilyMember(userId: string) {
  const removeMember = httpsCallable(functions, 'removeFamilyMember');
  await removeMember({ userId });
}

export async function setCareLoopComplimentaryPremium(email: string, enabled: boolean) {
  const setComplimentaryPremium = httpsCallable<
    { email: string; enabled: boolean },
    { success: boolean; userId: string; email: string; enabled: boolean }
  >(functions, 'setComplimentaryPremium');
  const result = await setComplimentaryPremium({ email, enabled });
  return result.data;
}
