/**
 * Idiomatic C++17 ACM reference implementations for high-frequency Hot 100 problems.
 * All 100 problems automatically receive tailored C++17 ACM starter templates in helper.ts.
 */
export const CPP_REFERENCES: Record<string, string> = {
  'two-sum': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long target;
    if (!(cin >> n >> target)) return 0;
    unordered_map<long long, int> seen;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        auto it = seen.find(target - x);
        if (it != seen.end()) {
            cout << it->second << ' ' << i << '\\n';
            return 0;
        }
        seen[x] = i;
    }
    return 0;
}`,
  'longest-consecutive': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    unordered_set<long long> s;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        s.insert(x);
    }
    int best = 0;
    for (long long x : s) {
        if (!s.count(x - 1)) {
            long long y = x;
            while (s.count(y)) ++y;
            best = max(best, (int)(y - x));
        }
    }
    cout << best << '\\n';
    return 0;
}`,
  'container-most-water': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> h(n);
    for (int i = 0; i < n; ++i) cin >> h[i];
    int l = 0, r = n - 1;
    long long best = 0;
    while (l < r) {
        best = max(best, min(h[l], h[r]) * (r - l));
        if (h[l] < h[r]) ++l;
        else --r;
    }
    cout << best << '\\n';
    return 0;
}`,
  'trapping-rain-water': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> h(n);
    for (int i = 0; i < n; ++i) cin >> h[i];
    int l = 0, r = n - 1;
    long long lm = 0, rm = 0, ans = 0;
    while (l < r) {
        if (h[l] < h[r]) {
            lm = max(lm, h[l]);
            ans += lm - h[l++];
        } else {
            rm = max(rm, h[r]);
            ans += rm - h[r--];
        }
    }
    cout << ans << '\\n';
    return 0;
}`,
  'longest-substring': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    getline(cin, s);
    vector<int> last(256, -1);
    int left = 0, best = 0;
    for (int i = 0; i < (int)s.size(); ++i) {
        unsigned char c = s[i];
        if (last[c] >= left) left = last[c] + 1;
        last[c] = i;
        best = max(best, i - left + 1);
    }
    cout << best << '\\n';
    return 0;
}`,
  'subarray-sum-k': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    cin >> n >> k;
    unordered_map<long long, long long> freq;
    freq[0] = 1;
    long long sum = 0, ans = 0;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        sum += x;
        if (freq.count(sum - k)) ans += freq[sum - k];
        freq[sum]++;
    }
    cout << ans << '\\n';
    return 0;
}`,
  'max-subarray': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    long long x, cur, best;
    cin >> x;
    cur = best = x;
    for (int i = 1; i < n; ++i) {
        cin >> x;
        cur = max(x, cur + x);
        best = max(best, cur);
    }
    cout << best << '\\n';
    return 0;
}`,
  'daily-temperatures': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> a(n), ans(n, 0), st;
    for (int i = 0; i < n; ++i) cin >> a[i];
    for (int i = 0; i < n; ++i) {
        while (!st.empty() && a[i] > a[st.back()]) {
            ans[st.back()] = i - st.back();
            st.pop_back();
        }
        st.push_back(i);
    }
    for (int i = 0; i < n; ++i) cout << ans[i] << (i + 1 == n ? '\\n' : ' ');
    return 0;
}`,
  'coin-change': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, amt;
    cin >> n >> amt;
    vector<int> coins(n);
    for (int i = 0; i < n; ++i) cin >> coins[i];
    const int INF = 1e9;
    vector<int> dp(amt + 1, INF);
    dp[0] = 0;
    for (int c : coins)
        for (int a = c; a <= amt; ++a)
            dp[a] = min(dp[a], dp[a - c] + 1);
    cout << (dp[amt] == INF ? -1 : dp[amt]) << '\\n';
    return 0;
}`,
  'longest-increasing-subseq': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> tails;
    for (int i = 0; i < n; ++i) {
        int x;
        cin >> x;
        auto it = lower_bound(tails.begin(), tails.end(), x);
        if (it == tails.end()) tails.push_back(x);
        else *it = x;
    }
    cout << tails.size() << '\\n';
    return 0;
}`,
  'lru-cache': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int cap, q;
    cin >> cap >> q;
    list<pair<int, int>> dq;
    unordered_map<int, list<pair<int, int>>::iterator> pos;
    while (q--) {
        string op;
        cin >> op;
        if (op == "PUT") {
            int k, v;
            cin >> k >> v;
            if (pos.count(k)) {
                dq.erase(pos[k]);
            }
            dq.push_front({k, v});
            pos[k] = dq.begin();
            if ((int)dq.size() > cap) {
                pos.erase(dq.back().first);
                dq.pop_back();
            }
        } else {
            int k;
            cin >> k;
            if (!pos.count(k)) {
                cout << -1 << '\\n';
            } else {
                auto kv = *pos[k];
                dq.erase(pos[k]);
                dq.push_front(kv);
                pos[k] = dq.begin();
                cout << kv.second << '\\n';
            }
        }
    }
    return 0;
}`,
}
