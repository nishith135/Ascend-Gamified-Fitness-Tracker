import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import HunterCardModal from '../components/HunterCardModal';

const RANK_COLORS = {
  E: 'text-neutral-600 bg-neutral-100 border-neutral-300',
  D: 'text-stone-700 bg-stone-100 border-stone-300',
  C: 'text-emerald-700 bg-emerald-50 border-emerald-300',
  B: 'text-blue-700 bg-blue-50 border-blue-300',
  A: 'text-purple-700 bg-purple-50 border-purple-300',
  S: 'text-amber-800 bg-amber-50 border-amber-400',
};

export default function SocialPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('leaderboard'); // 'leaderboard' | 'friends'

  // Leaderboard state
  const [scope, setScope] = useState('global'); // 'global' | 'friends'
  const [timeframe, setTimeframe] = useState('weekly'); // 'weekly' | 'all_time'
  const [leaderboard, setLeaderboard] = useState(null);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(true);

  // Friends state
  const [friendsData, setFriendsData] = useState({ friends: [], incoming: [], outgoing: [] });
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  // Hunter Card Modal state
  const [inspectedHunter, setInspectedHunter] = useState(null);

  // Fetch leaderboard
  const fetchLeaderboard = useCallback(async () => {
    try {
      setLoadingLeaderboard(true);
      const data = await api.getLeaderboard(scope, timeframe);
      setLeaderboard(data);
    } catch (err) {
      console.error('Failed to load leaderboard:', err);
    } finally {
      setLoadingLeaderboard(false);
    }
  }, [scope, timeframe]);

  // Fetch friends
  const fetchFriends = useCallback(async () => {
    try {
      setLoadingFriends(true);
      const data = await api.getFriends();
      setFriendsData(data);
    } catch (err) {
      console.error('Failed to load friends:', err);
    } finally {
      setLoadingFriends(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'leaderboard') {
      fetchLeaderboard();
    } else {
      fetchFriends();
    }
  }, [activeTab, fetchLeaderboard, fetchFriends]);

  // User search
  const handleSearch = async (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const results = await api.searchUsers(q);
      setSearchResults(results);
    } catch (err) {
      console.error('Failed to search athletes:', err);
    } finally {
      setSearching(false);
    }
  };

  const handleSendFriendRequest = async (username) => {
    try {
      const res = await api.sendFriendRequest(username);
      setActionMessage(res.detail || 'Request sent!');
      setTimeout(() => setActionMessage(''), 3000);
      fetchFriends();
      if (searchQuery) {
        const results = await api.searchUsers(searchQuery);
        setSearchResults(results);
      }
    } catch (err) {
      setActionMessage(err.message || 'Failed to send request');
      setTimeout(() => setActionMessage(''), 3000);
    }
  };

  const handleRespondFriendRequest = async (friendshipId, action) => {
    try {
      await api.respondFriendRequest(friendshipId, action);
      fetchFriends();
    } catch (err) {
      console.error('Failed to respond to request:', err);
    }
  };

  const handleRemoveFriend = async (userId) => {
    if (!window.confirm('Remove this athlete from your training network?')) return;
    try {
      await api.removeFriend(userId);
      fetchFriends();
    } catch (err) {
      console.error('Failed to remove friend:', err);
    }
  };

  const top3 = leaderboard?.entries?.slice(0, 3) || [];

  return (
    <div className="space-y-4 pb-6">
      {/* Header Banner */}
      <section className="app-card p-4 flex justify-between items-center">
        <div>
          <span className="text-[10px] font-bold text-[#1B4D3E] tracking-wider uppercase flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1B4D3E]"></span>
            ASCEND COMMUNITY
          </span>
          <h2 className="text-lg font-bold text-neutral-900 tracking-tight mt-0.5">
            Leaderboard & Network
          </h2>
        </div>

        {/* View My Card Button */}
        <button
          onClick={() => setInspectedHunter(user)}
          className="px-3 py-1.5 rounded-lg border border-[#CED4DA] hover:border-[#1B4D3E] bg-white text-xs font-semibold text-neutral-700 flex items-center gap-1.5 transition-colors"
        >
          <span className="material-symbols-outlined text-[16px] text-[#1B4D3E]">badge</span>
          My Card
        </button>
      </section>

      {/* Primary Tab Switcher */}
      <div className="flex bg-neutral-100 p-1 rounded-xl">
        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`flex-1 py-2 rounded-lg text-xs font-bold tracking-wide flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'leaderboard'
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">military_tech</span>
          Leaderboard
        </button>
        <button
          onClick={() => setActiveTab('friends')}
          className={`flex-1 py-2 rounded-lg text-xs font-bold tracking-wide flex items-center justify-center gap-1.5 transition-all relative ${
            activeTab === 'friends'
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">groups</span>
          Friends Network
          {friendsData.incoming.length > 0 && (
            <span className="w-2 h-2 rounded-full bg-[#1B4D3E] ml-1"></span>
          )}
        </button>
      </div>

      {actionMessage && (
        <div className="bg-[#1B4D3E]/10 border border-[#1B4D3E]/20 text-[#1B4D3E] text-xs font-semibold p-3 rounded-lg text-center animate-in">
          {actionMessage}
        </div>
      )}

      {/* ── TAB 1: LEADERBOARD ── */}
      {activeTab === 'leaderboard' && (
        <div className="space-y-4">
          {/* Subfilters */}
          <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
            {/* Scope Filter */}
            <div className="flex bg-neutral-100 p-1 rounded-lg">
              <button
                onClick={() => setScope('global')}
                className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                  scope === 'global' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500'
                }`}
              >
                Global
              </button>
              <button
                onClick={() => setScope('friends')}
                className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                  scope === 'friends' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500'
                }`}
              >
                Friends
              </button>
            </div>

            {/* Timeframe Filter */}
            <div className="flex bg-neutral-100 p-1 rounded-lg">
              <button
                onClick={() => setTimeframe('weekly')}
                className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                  timeframe === 'weekly' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500'
                }`}
              >
                Weekly
              </button>
              <button
                onClick={() => setTimeframe('all_time')}
                className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                  timeframe === 'all_time' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500'
                }`}
              >
                All-Time
              </button>
            </div>
          </div>

          {loadingLeaderboard ? (
            <div className="flex items-center justify-center min-h-[40vh]">
              <div className="w-8 h-8 border-4 border-[#1B4D3E] border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <>
              {/* Top 3 Podium */}
              {top3.length > 0 && (
                <div className="app-card p-4">
                  <div className="text-[10px] font-bold text-neutral-400 tracking-wider uppercase text-center mb-3">
                    Top Performers
                  </div>

                  <div className="flex justify-center items-end gap-2 sm:gap-4 pt-3 pb-1">
                    {/* #2 Rank (Silver) */}
                    {top3[1] && (
                      <div
                        onClick={() => setInspectedHunter(top3[1])}
                        className="flex-1 flex flex-col items-center cursor-pointer transition-transform hover:scale-105"
                      >
                        <div className="w-12 h-12 rounded-full border-2 border-slate-300 bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-base shadow-sm">
                          {top3[1].username.charAt(0).toUpperCase()}
                        </div>
                        <div className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-mono font-bold mt-1.5">
                          #2
                        </div>
                        <span className="text-xs text-neutral-800 font-bold mt-1 truncate max-w-[80px]">
                          {top3[1].username}
                        </span>
                        <span className="font-mono text-[10px] text-neutral-500">
                          {top3[1].xp.toLocaleString()} XP
                        </span>
                      </div>
                    )}

                    {/* #1 Rank (Gold) */}
                    {top3[0] && (
                      <div
                        onClick={() => setInspectedHunter(top3[0])}
                        className="flex-1 flex flex-col items-center cursor-pointer transition-transform hover:scale-105 -translate-y-2"
                      >
                        <div className="relative">
                          <span className="material-symbols-outlined text-amber-500 text-2xl absolute -top-5 left-1/2 -translate-x-1/2">
                            crown
                          </span>
                          <div className="w-16 h-16 rounded-full border-2 border-amber-400 bg-amber-50 flex items-center justify-center font-black text-amber-700 text-2xl shadow-md">
                            {top3[0].username.charAt(0).toUpperCase()}
                          </div>
                        </div>
                        <div className="bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded text-[11px] font-mono font-bold mt-1.5 shadow-sm">
                          #1
                        </div>
                        <span className="text-xs text-neutral-900 font-bold mt-1 truncate max-w-[90px]">
                          {top3[0].username}
                        </span>
                        <span className="font-mono text-xs text-[#1B4D3E] font-bold">
                          {top3[0].xp.toLocaleString()} XP
                        </span>
                      </div>
                    )}

                    {/* #3 Rank (Bronze) */}
                    {top3[2] && (
                      <div
                        onClick={() => setInspectedHunter(top3[2])}
                        className="flex-1 flex flex-col items-center cursor-pointer transition-transform hover:scale-105"
                      >
                        <div className="w-12 h-12 rounded-full border-2 border-amber-600 bg-amber-50 flex items-center justify-center font-bold text-amber-800 text-base shadow-sm">
                          {top3[2].username.charAt(0).toUpperCase()}
                        </div>
                        <div className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded text-[10px] font-mono font-bold mt-1.5">
                          #3
                        </div>
                        <span className="text-xs text-neutral-800 font-bold mt-1 truncate max-w-[80px]">
                          {top3[2].username}
                        </span>
                        <span className="font-mono text-[10px] text-neutral-500">
                          {top3[2].xp.toLocaleString()} XP
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Rankings Table */}
              <div className="app-card p-3">
                <div className="space-y-1.5">
                  {leaderboard?.entries?.map((entry) => {
                    const rankStyle = RANK_COLORS[entry.rank] || RANK_COLORS['E'];
                    const isSelf = entry.is_self;

                    return (
                      <div
                        key={entry.user_id}
                        onClick={() => setInspectedHunter(entry)}
                        className={`flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer ${
                          isSelf
                            ? 'bg-[#1B4D3E]/5 border-[#1B4D3E]/30 shadow-sm'
                            : 'bg-white border-[#E9ECEF] hover:bg-neutral-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-xs font-bold text-neutral-400 w-6 text-center">
                            #{entry.rank_number}
                          </span>

                          <div className="w-8 h-8 rounded-full bg-neutral-100 border border-[#CED4DA] flex items-center justify-center font-bold text-neutral-700 text-xs flex-shrink-0">
                            {entry.username.charAt(0).toUpperCase()}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-neutral-900 truncate">
                                {entry.username}
                              </span>
                              {isSelf && (
                                <span className="text-[9px] font-bold bg-[#1B4D3E] text-white px-1.5 py-0.2 rounded">
                                  YOU
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-mono text-neutral-500 flex items-center gap-1">
                              <span>Lv.{entry.level}</span>
                              <span>•</span>
                              <span className="flex items-center text-orange-500">
                                <span className="material-symbols-outlined text-[12px]">local_fire_department</span>
                                {entry.current_streak}d
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 flex-shrink-0">
                          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${rankStyle}`}>
                            {entry.rank}
                          </span>
                          <span className="font-mono text-xs font-bold text-neutral-900 min-w-[65px] text-right">
                            {entry.xp.toLocaleString()} XP
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {leaderboard?.entries?.length === 0 && (
                    <div className="text-center py-8 text-xs text-neutral-400">
                      No athletes found in this category.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── TAB 2: FRIENDS NETWORK ── */}
      {activeTab === 'friends' && (
        <div className="space-y-4">
          {/* Search / Add Athletes */}
          <div className="app-card p-4">
            <h3 className="text-xs text-neutral-900 font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-[#1B4D3E]">person_search</span>
              Find Athletes
            </h3>

            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearch}
                placeholder="Search athlete by username..."
                className="w-full bg-[#F8F9FA] border border-[#CED4DA] focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] rounded-lg pl-9 pr-3 py-2 text-neutral-900 text-xs outline-none"
              />
              <span
                className={`material-symbols-outlined absolute left-2.5 top-2.5 text-neutral-400 text-[18px] ${
                  searching ? 'animate-spin text-[#1B4D3E]' : ''
                }`}
              >
                {searching ? 'sync' : 'search'}
              </span>
            </div>

            {/* Search Results Dropdown */}
            {searchResults.length > 0 && (
              <div className="mt-3 space-y-2 border-t border-[#E9ECEF] pt-3">
                {searchResults.map((h) => (
                  <div
                    key={h.id}
                    className="flex justify-between items-center p-2 rounded-lg bg-[#F8F9FA] border border-[#E9ECEF]"
                  >
                    <div>
                      <div className="text-xs font-bold text-neutral-900">{h.username}</div>
                      <div className="text-[10px] text-neutral-500">
                        Lv.{h.level} • Tier {h.rank}
                      </div>
                    </div>

                    {h.friendship_status === 'none' && (
                      <button
                        onClick={() => handleSendFriendRequest(h.username)}
                        className="px-2.5 py-1 bg-[#1B4D3E] hover:bg-[#153e32] text-white rounded text-[11px] font-semibold transition-colors"
                      >
                        + Add Friend
                      </button>
                    )}
                    {h.friendship_status === 'pending_outgoing' && (
                      <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        Pending
                      </span>
                    )}
                    {h.friendship_status === 'friends' && (
                      <span className="text-[10px] font-semibold text-[#1B4D3E] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Friends ✓
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Incoming Requests */}
          {friendsData.incoming.length > 0 && (
            <div className="app-card p-4 border-amber-300 bg-amber-50/40">
              <h3 className="text-xs text-amber-800 font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">mail</span>
                Friend Requests ({friendsData.incoming.length})
              </h3>

              <div className="space-y-2">
                {friendsData.incoming.map((req) => (
                  <div
                    key={req.id}
                    className="flex justify-between items-center p-2.5 rounded-lg bg-white border border-amber-200"
                  >
                    <div>
                      <div className="text-xs font-bold text-neutral-900">{req.from_user.username}</div>
                      <div className="text-[10px] text-neutral-500">
                        Lv.{req.from_user.level} • Tier {req.from_user.rank}
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleRespondFriendRequest(req.id, 'accept')}
                        className="bg-[#1B4D3E] hover:bg-[#153e32] text-white px-2.5 py-1 rounded text-[11px] font-semibold transition-colors"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleRespondFriendRequest(req.id, 'decline')}
                        className="bg-neutral-100 hover:bg-neutral-200 text-neutral-600 px-2 py-1 rounded text-[11px] font-semibold transition-colors"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Friends List */}
          <div className="app-card p-4">
            <h3 className="text-xs text-neutral-900 font-bold uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-[#1B4D3E]">group</span>
              Training Partners ({friendsData.friends.length})
            </h3>

            {loadingFriends ? (
              <div className="text-center py-6">
                <div className="w-6 h-6 border-2 border-[#1B4D3E] border-t-transparent rounded-full animate-spin mx-auto"></div>
              </div>
            ) : (
              <div className="space-y-2">
                {friendsData.friends.map((f) => {
                  const rankStyle = RANK_COLORS[f.rank] || RANK_COLORS['E'];

                  return (
                    <div
                      key={f.id}
                      className="flex justify-between items-center p-2.5 rounded-lg bg-white border border-[#E9ECEF] hover:bg-neutral-50 transition-colors"
                    >
                      <div
                        onClick={() => setInspectedHunter(f)}
                        className="flex items-center gap-3 cursor-pointer min-w-0"
                      >
                        <div className="w-8 h-8 rounded-full bg-neutral-100 border border-[#CED4DA] flex items-center justify-center font-bold text-neutral-700 text-xs flex-shrink-0">
                          {f.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-neutral-900 truncate hover:text-[#1B4D3E]">
                            {f.username}
                          </div>
                          <div className="text-[10px] text-neutral-500 flex items-center gap-1.5">
                            <span>Lv.{f.level}</span>
                            <span className={`px-1 rounded border text-[9px] font-mono ${rankStyle}`}>
                              {f.rank}
                            </span>
                            <span className="text-orange-500 font-bold">{f.current_streak}d</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setInspectedHunter(f)}
                          className="px-2 py-1 rounded bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[10px] font-semibold transition-colors"
                          title="View Athlete Card"
                        >
                          Card
                        </button>
                        <button
                          onClick={() => handleRemoveFriend(f.id)}
                          className="w-7 h-7 flex items-center justify-center text-neutral-400 hover:text-[#FA5252] transition-colors rounded"
                          title="Remove Friend"
                          aria-label="Remove Friend"
                        >
                          <span className="material-symbols-outlined text-[16px]">person_remove</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {friendsData.friends.length === 0 && (
                  <div className="text-center py-6 text-neutral-400 text-xs">
                    No friends added yet. Use the search bar above to connect with fellow athletes!
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ATHLETE CARD MODAL */}
      {inspectedHunter && (
        <HunterCardModal
          hunter={inspectedHunter}
          onClose={() => setInspectedHunter(null)}
        />
      )}
    </div>
  );
}
