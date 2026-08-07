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
