/* eslint-disable react/no-array-index-key */
import { clearRecentSearch, removeSelectedRecent } from '@/redux/actions/filterActions';
import React, { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';

const SearchBar = () => {
  const [searchInput, setSearchInput] = useState('');
  const { filter, isLoading } = useSelector((state) => ({
    filter: state.filter,
    isLoading: state.app.loading
  }));
  const searchbarRef = useRef(null);
  const history = useHistory();
  const dispatch = useDispatch();

  const executeSearch = (term) => {
    const cleaned = (term ?? searchInput).trim();
    if (searchbarRef.current) {
      searchbarRef.current.classList.remove('is-open-recent-search');
    }
    if (!cleaned) {
      history.push('/shop');
      return;
    }
    history.push(`/search/${encodeURIComponent(cleaned.toLowerCase())}`);
  };

  const onSearchChange = (e) => {
    const val = e.target.value.trimStart();
    setSearchInput(val);
  };

  const onKeyUp = (e) => {
    if (e.keyCode === 13) {
      e.target.blur();
      executeSearch(searchInput);
    }
  };

  const recentSearchClickHandler = (e) => {
    const searchBar = e.target.closest('.ut-searchbar');
    if (!searchBar && searchbarRef.current) {
      searchbarRef.current.classList.remove('is-open-recent-search');
      document.removeEventListener('click', recentSearchClickHandler);
    }
  };

  const onFocusInput = (e) => {
    e.target.select();
    if (filter.recent.length !== 0 && searchbarRef.current) {
      searchbarRef.current.classList.add('is-open-recent-search');
      document.addEventListener('click', recentSearchClickHandler);
    }
  };

  const onClickRecentSearch = (keyword) => {
    setSearchInput(keyword);
    executeSearch(keyword);
  };

  const onClearRecent = () => {
    dispatch(clearRecentSearch());
  };

  return (
    <div className="ut-searchbar" ref={searchbarRef}>
      <input
        className="ut-searchbar-input"
        onChange={onSearchChange}
        onKeyUp={onKeyUp}
        onFocus={onFocusInput}
        placeholder="Search"
        aria-label="Search handcrafted miniatures"
        readOnly={isLoading}
        type="text"
        value={searchInput}
      />
      <button
        type="button"
        className="ut-searchbar-btn"
        aria-label="Search"
        onClick={() => executeSearch(searchInput)}
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#4A2E1B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7.5" />
          <path d="M20 20l-3.8-3.8" />
        </svg>
      </button>

      {filter.recent.length !== 0 && (
        <div className="searchbar-recent">
          <div className="searchbar-recent-header">
            <h5>Recent Search</h5>
            <h5
              className="searchbar-recent-clear text-subtle"
              onClick={onClearRecent}
              role="presentation"
            >
              Clear
            </h5>
          </div>
          {filter.recent.map((item, index) => (
            <div
              className="searchbar-recent-wrapper"
              key={`search-${item}-${index}`}
            >
              <h5
                className="searchbar-recent-keyword margin-0"
                onClick={() => onClickRecentSearch(item)}
                role="presentation"
              >
                {item}
              </h5>
              <span
                className="searchbar-recent-button text-subtle"
                onClick={() => dispatch(removeSelectedRecent(item))}
                role="presentation"
              >
                ×
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
