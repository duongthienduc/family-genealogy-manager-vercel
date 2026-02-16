import React, { createContext, useContext, useState } from 'react';

export type Language = 'vi' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations = {
  vi: {
    'app.title': 'Gia Phả họ Dương',
    'app.subtitle': 'Hệ thống quản lý gia phả bảo mật',
    'login.admin': 'Đăng nhập',
    'login.guest': 'Đăng nhập Khách',
    'login.demo': 'Tài khoản: admin/admin123 hoặc family/family123',
    'login.username': 'Tên đăng nhập',
    'login.password': 'Mật khẩu',
    'login.rememberMe': 'Ghi nhớ đăng nhập',
    'login.enter': 'Xác nhận',
    'login.back': 'Quay lại',
    'login.error': 'Sai thông tin đăng nhập',
    
    'nav.tree': 'Cây gia phả',
    'nav.table': 'Danh sách',
    'nav.stats': 'Thống kê',
    'search.placeholder': 'Tìm thành viên...',
    'search.noResults': 'Không tìm thấy kết quả',
    'btn.addMember': 'Thêm thành viên',
    'btn.logout': 'Đăng xuất',
    'btn.export': 'Xuất JSON',
    'btn.save': 'Lưu',
    'btn.cancel': 'Hủy',
    'btn.delete': 'Xóa',
    'btn.edit': 'Sửa hồ sơ',
    'btn.generate': 'Tạo',
    'btn.regenerate': 'Tạo lại',
    'btn.explore': 'Khám phá',
    'btn.refresh': 'Làm mới',
    'btn.uploadPhoto': 'Tải ảnh lên',
    'btn.removePhoto': 'Xóa ảnh',
    'btn.view': 'Xem',
    'btn.create': 'Tạo người dùng',
    'btn.changePassword': 'Đổi mật khẩu',
    'btn.reset': 'Đặt lại',
    
    'menu.account': 'Tài khoản',
    'menu.viewAccount': 'Thông tin tài khoản',
    'menu.signedInAs': 'Đang đăng nhập',

    'admin.users': 'Quản lý Người dùng',
    'admin.manageUsers': 'Quản lý Tài khoản Hệ thống',
    'admin.createUser': 'Tạo tài khoản mới',
    'admin.role': 'Vai trò',
    'admin.confirmDelete': 'Xóa người dùng này?',
    'admin.you': 'Bạn',
    'admin.resetTitle': 'Đặt lại Mật khẩu',
    
    'stats.totalMembers': 'Tổng thành viên',
    'stats.living': 'Đang sống',
    'stats.avgLifespan': 'Tuổi thọ TB',
    'stats.generations': 'Số thế hệ',
    'stats.genderDist': 'Phân bố giới tính',
    'stats.birthsByDecade': 'Sinh theo thập kỷ',
    'stats.auditLog': 'Nhật ký hoạt động',
    'stats.auditAction': 'Hành động',
    'stats.auditDetails': 'Chi tiết',
    'stats.auditTime': 'Thời gian',
    'gender.male': 'Nam',
    'gender.female': 'Nữ',
    'gender.other': 'Khác',
    
    'table.name': 'Họ và Tên',
    'table.gender': 'Giới tính',
    'table.dates': 'Năm sinh - Mất',
    'table.status': 'Trạng thái',
    'table.actions': 'Thao tác',
    
    'detail.living': 'Đang sống',
    'detail.deceased': 'Đã mất',
    'detail.born': 'Sinh',
    'detail.died': 'Mất',
    'detail.parents': 'Cha mẹ',
    'detail.father': 'Cha',
    'detail.mother': 'Mẹ',
    'detail.spouses': 'Vợ/Chồng',
    'detail.children': 'Con cái',
    'detail.noSpouses': 'Chưa ghi nhận',
    'detail.noChildren': 'Chưa ghi nhận',
    'detail.aiInsights': 'Thông tin AI',
    'detail.aiBio': 'Tiểu sử AI',
    'detail.aiHistory': 'Bối cảnh lịch sử',
    'detail.notes': 'Ghi chú',
    'detail.clickGenerate': 'Nhấn tạo để viết tiểu sử dựa trên dữ liệu.',
    'detail.seeHistory': 'Xem bối cảnh thế giới khi họ sinh ra.',
    
    'form.addTitle': 'Thêm thành viên mới',
    'form.editTitle': 'Chỉnh sửa thành viên',
    'form.firstName': 'Tên (Tên gọi)',
    'form.lastName': 'Họ và Tên đệm',
    'form.gender': 'Giới tính',
    'form.photo': 'Ảnh đại diện',
    'form.photoSuccess': 'Tải ảnh thành công',
    'form.photoError': 'Lỗi khi tải ảnh',
    'form.deceasedCheck': 'Đã mất',
    'form.dob': 'Ngày sinh',
    'form.dod': 'Ngày mất',
    'form.father': 'Cha',
    'form.mother': 'Mẹ',
    'form.spouse': 'Vợ/Chồng (Tùy chọn)',
    'form.bio': 'Tiểu sử / Ghi chú',
    'form.unknown': 'Không rõ',
    'form.none': 'Không',
    'form.deleteConfirmTitle': 'Xác nhận xóa',
    'form.deleteConfirm': 'Bạn có chắc muốn xóa thành viên này? Hành động này không thể hoàn tác.',
    'form.fileSizeError': 'Kích thước ảnh quá lớn. Vui lòng chọn ảnh dưới 5MB.',
    'form.newPassword': 'Mật khẩu mới',
    'form.currentPassword': 'Mật khẩu hiện tại',
    'form.confirmPassword': 'Xác nhận mật khẩu mới',

    'toast.saveSuccess': 'Đã lưu thành công!',
    'toast.saveError': 'Lỗi khi lưu.',
    'toast.deleteSuccess': 'Đã xóa thành công!',
    'toast.deleteError': 'Lỗi khi xóa.',
    'toast.passwordChanged': 'Đã cập nhật mật khẩu!',
    'error.passwordMismatch': 'Mật khẩu xác nhận không khớp',

    'tree.scrollZoom': 'Cuộn để phóng to • Kéo để di chuyển • Nhấn +/- để mở rộng'
  },
  en: {
    'app.title': 'The Duong Family Genealogy',
    'app.subtitle': 'Secure Family Genealogy Management System',
    'login.admin': 'Login',
    'login.guest': 'Login as Guest',
    'login.demo': 'Accounts: admin/admin123 or family/family123',
    'login.username': 'Username',
    'login.password': 'Password',
    'login.rememberMe': 'Remember me',
    'login.enter': 'Login',
    'login.back': 'Back',
    'login.error': 'Invalid credentials',

    'nav.tree': 'Family Tree',
    'nav.table': 'List View',
    'nav.stats': 'Statistics',
    'search.placeholder': 'Search member...',
    'search.noResults': 'No results found',
    'btn.addMember': 'Add Member',
    'btn.logout': 'Logout',
    'btn.export': 'Export JSON',
    'btn.save': 'Save Member',
    'btn.cancel': 'Cancel',
    'btn.delete': 'Delete Member',
    'btn.edit': 'Edit Profile',
    'btn.generate': 'Generate',
    'btn.regenerate': 'Regenerate',
    'btn.explore': 'Explore',
    'btn.refresh': 'Refresh',
    'btn.uploadPhoto': 'Upload Photo',
    'btn.removePhoto': 'Remove Photo',
    'btn.view': 'View',
    'btn.create': 'Create User',
    'btn.changePassword': 'Change Password',
    'btn.reset': 'Reset',

    'menu.account': 'Account',
    'menu.viewAccount': 'Account Info',
    'menu.signedInAs': 'Signed in as',

    'admin.users': 'Manage Users',
    'admin.manageUsers': 'System User Management',
    'admin.createUser': 'Create New User',
    'admin.role': 'Role',
    'admin.confirmDelete': 'Delete this user?',
    'admin.you': 'You',
    'admin.resetTitle': 'Reset Password',

    'stats.totalMembers': 'Total Members',
    'stats.living': 'Living',
    'stats.avgLifespan': 'Avg Lifespan',
    'stats.generations': 'Generations',
    'stats.genderDist': 'Gender Distribution',
    'stats.birthsByDecade': 'Births by Decade',
    'stats.auditLog': 'Audit Log',
    'stats.auditAction': 'Action',
    'stats.auditDetails': 'Details',
    'stats.auditTime': 'Time',
    'gender.male': 'Male',
    'gender.female': 'Female',
    'gender.other': 'Other',
    
    'table.name': 'Full Name',
    'table.gender': 'Gender',
    'table.dates': 'Birth - Death',
    'table.status': 'Status',
    'table.actions': 'Actions',

    'detail.living': 'Living',
    'detail.deceased': 'Deceased',
    'detail.born': 'Born',
    'detail.died': 'Died',
    'detail.parents': 'Parents',
    'detail.father': 'Father',
    'detail.mother': 'Mother',
    'detail.spouses': 'Spouses',
    'detail.children': 'Children',
    'detail.noSpouses': 'No spouses recorded',
    'detail.noChildren': 'No children recorded',
    'detail.aiInsights': 'AI Insights',
    'detail.aiBio': 'AI Biography',
    'detail.aiHistory': 'Historical Context',
    'detail.notes': 'Notes',
    'detail.clickGenerate': 'Click generate to create a life story based on available data.',
    'detail.seeHistory': 'See what was happening in the world when they were born.',

    'form.addTitle': 'Add New Member',
    'form.editTitle': 'Edit Member',
    'form.firstName': 'Given Name',
    'form.lastName': 'Family Name',
    'form.gender': 'Gender',
    'form.photo': 'Profile Photo',
    'form.photoSuccess': 'Photo uploaded successfully',
    'form.photoError': 'Error uploading file',
    'form.deceasedCheck': 'Deceased',
    'form.dob': 'Date of Birth',
    'form.dod': 'Date of Death',
    'form.father': 'Father',
    'form.mother': 'Mother',
    'form.spouse': 'Spouse (Optional)',
    'form.bio': 'Biography / Notes',
    'form.unknown': 'Unknown',
    'form.none': 'None',
    'form.deleteConfirmTitle': 'Confirm Delete',
    'form.deleteConfirm': 'Are you sure you want to delete this member? This cannot be undone.',
    'form.fileSizeError': 'File is too large. Max 5MB.',
    'form.newPassword': 'New Password',
    'form.currentPassword': 'Current Password',
    'form.confirmPassword': 'Confirm New Password',

    'toast.saveSuccess': 'Saved successfully!',
    'toast.saveError': 'Error saving member.',
    'toast.deleteSuccess': 'Deleted successfully!',
    'toast.deleteError': 'Error deleting member.',
    'toast.passwordChanged': 'Password updated successfully!',
    'error.passwordMismatch': 'Passwords do not match',

    'tree.scrollZoom': 'Scroll to zoom • Drag to pan • Click +/- to expand'
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('vi');

  const t = (key: string) => {
    return (translations[language] as any)[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};