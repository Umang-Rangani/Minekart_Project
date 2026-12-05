import React, { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutGrid,
  Package,
  ShoppingBag,
  Users,
  Tag,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  MessageSquare,
  LogOut,
  Bell,
  CheckCheck,
  ShoppingCart,
  PackageCheck,
  XCircle,
  CreditCard,
  Info,
  Clock,
  BrainCircuit,
} from "lucide-react";
import { MdDashboard } from "react-icons/md";
import { TbCategory2 } from "react-icons/tb";
import { useUser } from "../context/userProvider";
import { useAdminNotifications } from "../context/AdminNotificationProvider";
import { SECTION_KEYS } from "../constants/permission";
import { hasAnySectionPermission } from "../lib/permission";

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const notificationRef = useRef(null);

  const { user, logout } = useUser();
  const navigate = useNavigate();

  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } =
    useAdminNotifications();

  const menuItems = [
    {
      name: "Dashboard",
      path: "/admin",
      icon: MdDashboard,
      section: SECTION_KEYS.Dashboard,
    },
    {
      name: "Category",
      path: "/admin/category",
      icon: LayoutGrid,
      section: SECTION_KEYS.Category,
    },
    {
      name: "SubCategory",
      path: "/admin/subcategory",
      icon: TbCategory2,
      section: SECTION_KEYS.SubCategory,
    },
    {
      name: "Brand",
      path: "/admin/brand",
      icon: Tag,
      section: SECTION_KEYS.Brand,
    },
    {
      name: "Products",
      path: "/admin/products",
      icon: Package,
      section: SECTION_KEYS.Product,
    },
    {
      name: "Orders",
      path: "/admin/orders",
      icon: ShoppingBag,
      section: SECTION_KEYS.Order,
    },
    {
      name: "Users",
      path: "/admin/users",
      icon: Users,
      section: SECTION_KEYS.User,
    },
    {
      name: "Notifications",
      path: "/admin/notifications",
      icon: Bell,
      section: SECTION_KEYS.Notification,
    },
    {
      name: "Contact Messages",
      path: "/admin/contact-messages",
      icon: MessageSquare,
      section: SECTION_KEYS.Contact,
    },

    {
      name: "Review Analysis",
      path: "/admin/review-analysis",
      icon: BrainCircuit,
      section: SECTION_KEYS.ReviewAnalysis,
    },
  ].filter((item) => hasAnySectionPermission(user, item.section));

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setNotificationOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const getNotificationIcon = (type) => {
    switch (type) {
      case "NEW_ORDER":
        return <ShoppingCart size={17} />;

      case "USER_CANCELLED_ORDER":
        return <XCircle size={17} />;

      case "ORDER_RETURN_REQUESTED":
        return <PackageCheck size={17} />;

      case "PAYMENT_RECEIVED":
        return <CreditCard size={17} />;

      case "PAYMENT_FAILED":
        return <XCircle size={17} />;

      case "SYSTEM":
        return <Info size={17} />;

      default:
        return <Bell size={17} />;
    }
  };

  const getNotificationIconStyle = (type) => {
    switch (type) {
      case "NEW_ORDER":
        return "bg-mk-success-soft text-mk-success";

      case "USER_CANCELLED_ORDER":
      case "PAYMENT_FAILED":
        return "bg-mk-danger-soft text-mk-danger";

      case "ORDER_RETURN_REQUESTED":
        return "bg-mk-surface text-mk-warning";

      case "PAYMENT_RECEIVED":
        return "bg-mk-success-soft text-mk-success";

      case "SYSTEM":
        return "bg-mk-surface text-mk-admin";

      default:
        return "bg-mk-surface text-mk-admin";
    }
  };

  const formatNotificationTime = (date) => {
    if (!date) return "";

    const createdAt = new Date(date);
    const now = new Date();

    const difference = Math.floor((now.getTime() - createdAt.getTime()) / 1000);

    if (difference < 60) {
      return "Just now";
    }

    const minutes = Math.floor(difference / 60);

    if (minutes < 60) {
      return `${minutes} min ago`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
      return `${hours} hr ago`;
    }

    const days = Math.floor(hours / 24);

    if (days < 7) {
      return `${days} day${days > 1 ? "s" : ""} ago`;
    }

    return createdAt.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await markAsRead(notification._id);
    }

    setNotificationOpen(false);

    if (notification.orderId?.orderId) {
      navigate(`/admin/orders/${notification.orderId.orderId}`);
      return;
    }

    if (notification.orderId?._id) {
      navigate(`/admin/orders/${notification.orderId._id}`);
      return;
    }

    if (notification.userId?._id) {
      navigate(`/admin/users/${notification.userId._id}`);
    }
  };

  return (
    <div className="min-h-screen bg-mk-bg-admin text-mk-ink-admin">
      {/* HEADER */}
      <header className="fixed left-0 right-0 top-0 z-50 h-17 border-b border-mk-border-admin bg-mk-bg/95 backdrop-blur-md">
        <div className="flex h-full items-center justify-between px-5 lg:px-7">
          {/* LEFT */}
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-mk-admin text-white shadow-sm">
              <ShieldCheck size={21} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight text-mk-ink-admin">
                Mine<span className="text-mk-admin">Kart</span>
              </h1>

              <p className="text-[11px] font-medium text-mk-subtle">
                Admin Panel
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              title={sidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
              className="ml-2 flex size-9 items-center justify-center rounded-lg text-mk-muted-admin transition hover:bg-mk-surface hover:text-mk-ink-admin"
            >
              {sidebarOpen ? (
                <ChevronLeft size={21} />
              ) : (
                <ChevronRight size={21} />
              )}
            </button>
          </div>

          {/* RIGHT */}
          <div className="flex items-center gap-3 sm:gap-5">
            {/* NOTIFICATION */}
            <div ref={notificationRef} className="relative">
              <button
                type="button"
                onClick={() => setNotificationOpen((prev) => !prev)}
                title="Notifications"
                className={`relative flex size-10 items-center justify-center rounded-xl transition ${notificationOpen ? "bg-mk-surface text-mk-ink-admin" : "text-mk-muted-admin hover:bg-mk-surface hover:text-mk-ink-admin"}`}
              >
                <Bell
                  size={20}
                  strokeWidth={1.9}
                  className={unreadCount > 0 ? "text-mk-admin" : ""}
                />

                {unreadCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-mk-admin px-1 py-0.5 text-[9px] font-bold leading-none text-white shadow-sm">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {/* NOTIFICATION DROPDOWN */}
              {notificationOpen && (
                <div className="absolute right-0 top-12 z-70 w-90 overflow-hidden rounded-2xl border border-mk-border-admin bg-mk-bg shadow-[0_18px_45px_rgba(63,58,53,0.14)] sm:w-96">
                  {/* HEADER */}
                  <div className="flex items-center justify-between border-b border-mk-border-admin px-4 py-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-mk-ink-admin">
                          Notifications
                        </h3>

                        {unreadCount > 0 && (
                          <span className="rounded-full bg-mk-surface px-2 py-0.5 text-[9px] font-bold text-mk-admin">
                            {unreadCount} new
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 text-[10px] font-medium text-mk-subtle">
                        Stay updated with your store
                      </p>
                    </div>

                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[10px] font-bold text-mk-admin transition hover:bg-mk-surface"
                      >
                        <CheckCheck size={14} />
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* LIST */}
                  <div className="max-h-105 overflow-y-auto">
                    {loading ? (
                      <div className="space-y-3 p-4">
                        {[1, 2, 3].map((item) => (
                          <div key={item} className="flex gap-3">
                            <div className="minekart-admin-shimmer size-10 shrink-0 rounded-xl" />

                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="minekart-admin-shimmer h-3 w-32 rounded" />
                              <div className="minekart-admin-shimmer h-2.5 w-full rounded" />
                              <div className="minekart-admin-shimmer h-2.5 w-20 rounded" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
                        <div className="flex size-14 items-center justify-center rounded-2xl bg-mk-surface text-mk-subtle">
                          <Bell size={24} strokeWidth={1.7} />
                        </div>

                        <p className="mt-4 text-sm font-bold text-mk-ink-admin">
                          No notifications
                        </p>

                        <p className="mt-1 max-w-58 text-[11px] leading-5 text-mk-subtle">
                          You are all caught up. New store activity will appear
                          here.
                        </p>
                      </div>
                    ) : (
                      notifications.map((notification) => (
                        <button
                          key={notification._id}
                          type="button"
                          onClick={() => handleNotificationClick(notification)}
                          className={`relative flex w-full gap-3 border-b border-mk-border-admin px-4 py-3.5 text-left transition last:border-b-0 ${notification.isRead ? "bg-mk-bg hover:bg-mk-surface" : "bg-mk-bg-admin hover:bg-mk-surface"}`}
                        >
                          {!notification.isRead && (
                            <span className="absolute left-2 top-5 size-1.5 rounded-full bg-mk-admin" />
                          )}

                          <div
                            className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${getNotificationIconStyle(notification.type)}`}
                          >
                            {getNotificationIcon(notification.type)}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={`text-xs ${notification.isRead ? "font-semibold text-mk-admin-hover" : "font-bold text-mk-ink-admin"}`}
                              >
                                {notification.title}
                              </p>

                              {!notification.isRead && (
                                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-mk-admin" />
                              )}
                            </div>

                            <p className="mt-1 line-clamp-2 text-[11px] leading-4.5 text-mk-muted-admin">
                              {notification.message}
                            </p>

                            <div className="mt-2 flex items-center gap-2">
                              <Clock size={11} className="text-mk-subtle" />

                              <span className="text-[9px] font-medium text-mk-subtle">
                                {formatNotificationTime(notification.createdAt)}
                              </span>

                              {notification.orderId?.orderId && (
                                <>
                                  <span className="text-mk-border-admin">
                                    •
                                  </span>

                                  <span className="truncate text-[9px] font-bold text-mk-admin">
                                    {notification.orderId.orderId}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>

                  {/* FOOTER */}
                  {!loading && (
                    <div className="border-t border-mk-border-admin bg-mk-bg-admin px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setNotificationOpen(false);
                          navigate("/admin/notifications");
                        }}
                        className="w-full rounded-lg py-2 text-center text-[10px] font-bold text-mk-admin transition hover:bg-mk-surface hover:text-mk-ink-admin"
                      >
                        View all notifications
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ADMIN USER */}
            <div className="hidden items-center gap-2 sm:flex">
              <ShieldCheck size={17} className="text-mk-admin" />

              <p className="text-sm font-semibold text-mk-ink-admin">
                {user?.name}
              </p>

              <span className="rounded-full bg-mk-surface px-2.5 py-1 text-[10px] font-bold text-mk-admin-hover">
                {user?.role.toUpperCase()}
              </span>
            </div>

            {/* LOGOUT */}
            <button
              type="button"
              onClick={() => {
                navigate("/");
                logout();
              }}
              title="Logout"
              className="flex h-9 items-center gap-2 rounded-lg border border-mk-border-admin bg-mk-bg-admin px-3 text-xs font-bold text-mk-muted-admin transition hover:border-mk-border-admin hover:bg-mk-surface hover:text-mk-ink-admin"
            >
              <LogOut size={16} strokeWidth={2} />

              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* SIDEBAR */}
      <aside
        className={`fixed bottom-0 left-0 top-17 z-40 border-r border-mk-border-admin bg-mk-bg-admin transition-all duration-300 ${sidebarOpen ? "w-60" : "w-18"}`}
      >
        <div
          className={`flex h-full flex-col py-5 ${sidebarOpen ? "px-4" : "px-2"}`}
        >
          <p
            className={`mb-3 text-[11px] font-semibold uppercase tracking-wider text-mk-subtle ${sidebarOpen ? "px-3" : "text-center"}`}
          >
            {sidebarOpen ? "Main Menu" : "Menu"}
          </p>

          <nav className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/admin"}
                  title={!sidebarOpen ? item.name : ""}
                  className={({ isActive }) =>
                    `group flex h-11 items-center rounded-xl text-sm font-medium transition ${sidebarOpen ? "gap-3 px-3.5" : "justify-center px-0"} ${
                      isActive
                        ? "bg-mk-admin text-white shadow-sm"
                        : "text-mk-muted-admin hover:bg-mk-surface hover:text-mk-ink-admin"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="relative">
                        <Icon size={19} strokeWidth={isActive ? 2.2 : 1.9} />

                        {/* COLLAPSED UNREAD BADGE */}
                        {item.path === "/admin/notifications" &&
                          unreadCount > 0 &&
                          !sidebarOpen && (
                            <span className="absolute -right-2 -top-2 flex size-4 items-center justify-center rounded-full bg-mk-admin text-[8px] font-bold text-white">
                              {unreadCount > 9 ? "9+" : unreadCount}
                            </span>
                          )}
                      </div>

                      {sidebarOpen && (
                        <>
                          <span className="flex-1">{item.name}</span>

                          {/* SIDEBAR UNREAD BADGE */}
                          {item.path === "/admin/notifications" &&
                            unreadCount > 0 && (
                              <span
                                className={`flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[9px] font-bold ${isActive ? "bg-white/20 text-white" : "bg-mk-surface text-mk-admin"}`}
                              >
                                {unreadCount > 99 ? "99+" : unreadCount}
                              </span>
                            )}
                        </>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="my-5 border-t border-mk-border-admin" />

          {sidebarOpen && (
            <div className="mt-auto rounded-2xl border border-mk-border-admin bg-mk-surface p-4">
              <p className="text-xs font-semibold text-mk-ink-admin">
                MineKart Admin
              </p>

              <p className="mt-1 text-[11px] leading-5 text-mk-subtle">
                Manage your store, products and orders.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main
        className={`min-h-screen pt-17 transition-all duration-300 ${sidebarOpen ? "lg:pl-60" : "lg:pl-18"}`}
      >
        <div className="flex min-h-[calc(100vh-68px)] flex-col">
          <div className="flex-1 p-4">
            <Outlet />
          </div>

          {/* ADMIN FOOTER */}
          <footer className="mt-20 border-t border-mk-border-admin bg-mk-bg px-5 py-4 lg:px-7">
            <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
              <div>
                <p className="text-xs font-bold text-mk-ink-admin">
                  Mine
                  <span className="text-mk-admin">Kart</span> Admin Panel
                </p>

                <p className="mt-0.5 text-[10px] font-medium text-mk-subtle">
                  Manage your store with ease.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium text-mk-subtle">
                  Designed & Developed by
                </span>

                <span className="rounded-lg bg-mk-surface px-2.5 py-1 text-[11px] font-extrabold text-mk-admin">
                  Rangani Umang 🤍
                </span>
              </div>
            </div>
          </footer>
        </div>
      </main>

      <style>{`
        @keyframes minekartAdminShimmer {
          0% {
            background-position: -500px 0;
          }

          100% {
            background-position: 500px 0;
          }
        }

        .minekart-admin-shimmer {
          background: linear-gradient(
            90deg,
            #e9e4dd 25%,
            #f6f3ee 37%,
            #e9e4dd 63%
          );
          background-size: 500px 100%;
          animation: minekartAdminShimmer 1.35s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
