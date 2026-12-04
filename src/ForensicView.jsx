import React, { useState, useEffect, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import allSetsData from "./forensic_all_sets.json";
import sortedSetsData from "./forensic_sorted_sets.json";
import rawTopicsData from "./forensic_raw_questions.json";
import "./ForensicView.css";

const formatSetRefs = (cards) => {
  const out = [];
  for (const ref of cards || []) {
    const m = ref.match(/^C(\d{2})-Q(\d{1,2})$/);
    if (m) {
      out.push(`Set-${m[1]} Q-${String(parseInt(m[2], 10)).padStart(2, "0")}`);
    }
  }
  return out.join(", ");
};

const setKeys = Object.keys(allSetsData).sort();

function ForensicView() {
  const [currentSet, setCurrentSet] = useState("01"); // "01", "02", or "raw"
  const [setViewMode, setSetViewMode] = useState("cards"); // "cards" or "topics"
  const [currentCardKey, setCurrentCardKey] = useState("01");
  const [currentSortedItemIdx, setCurrentSortedItemIdx] = useState(0);
  const [currentTopicIdx, setCurrentTopicIdx] = useState(0);
  const [openQuestions, setOpenQuestions] = useState({});
  const [showCredits, setShowCredits] = useState(false);

  // Mode helpers
  const isRawMode = currentSet === "raw";
  const isSortedTopicMode = !isRawMode && setViewMode === "topics";

  // Set 1 & 2 card data
  const currentSetCards = allSetsData[currentSet] || allSetsData["01"];
  const cardKeys = Object.keys(currentSetCards).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  const cardData = currentSetCards[currentCardKey] || currentSetCards["01"];

  // Set 1 & 2 sorted topic data
  const sortedItems = sortedSetsData[currentSet] || sortedSetsData["01"];
  const currentSortedItem = sortedItems[currentSortedItemIdx] || sortedItems[0];

  // Raw data
  const currentTopic = rawTopicsData[currentTopicIdx] || rawTopicsData[0];

  // Group raw questions by broad source (54 Batch vs Photo Solution)
  const groupedRawQuestions = useMemo(() => {
    if (!isRawMode || !currentTopic) return [];
    const groups = [];
    let currentGroup = null;
    currentTopic.questions.forEach((q) => {
      const groupTitle =
        q.source === "Photo Solution"
          ? "Teachers Questions"
          : "54 Batch Viva Questions";
      if (!currentGroup || currentGroup.source !== q.source) {
        currentGroup = {
          source: q.source,
          title: groupTitle,
          questions: []
        };
        groups.push(currentGroup);
      }
      currentGroup.questions.push(q);
    });
    return groups;
  }, [isRawMode, currentTopic]);

  const handleSetChange = (newSet) => {
    setCurrentSet(newSet);
    if (newSet !== "raw") {
      setCurrentCardKey("01");
      setCurrentSortedItemIdx(0);
    } else {
      setCurrentTopicIdx(0);
    }
    setOpenQuestions({});
  };

  const handleViewModeChange = (mode) => {
    setSetViewMode(mode);
    setOpenQuestions({});
  };

  const handleCardChange = (newKey) => {
    setCurrentCardKey(newKey);
    setOpenQuestions({});
  };

  const handleSortedItemChange = (newIdx) => {
    setCurrentSortedItemIdx(newIdx);
    setOpenQuestions({});
  };

  const handleTopicChange = (newIdx) => {
    setCurrentTopicIdx(newIdx);
    setOpenQuestions({});
  };

  // Navigation index
  const currentIdx = cardKeys.indexOf(currentCardKey);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
      if (e.key === "ArrowLeft") {
        if (isRawMode) {
          if (currentTopicIdx > 0) handleTopicChange(currentTopicIdx - 1);
        } else if (isSortedTopicMode) {
          if (currentSortedItemIdx > 0) handleSortedItemChange(currentSortedItemIdx - 1);
        } else {
          if (currentIdx > 0) handleCardChange(cardKeys[currentIdx - 1]);
        }
      } else if (e.key === "ArrowRight") {
        if (isRawMode) {
          if (currentTopicIdx < rawTopicsData.length - 1) handleTopicChange(currentTopicIdx + 1);
        } else if (isSortedTopicMode) {
          if (currentSortedItemIdx < sortedItems.length - 1) handleSortedItemChange(currentSortedItemIdx + 1);
        } else {
          if (currentIdx < cardKeys.length - 1) handleCardChange(cardKeys[currentIdx + 1]);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRawMode, isSortedTopicMode, currentIdx, currentSortedItemIdx, currentTopicIdx, sortedItems.length]);

  const toggleQuestion = (qId) => {
    setOpenQuestions((prev) => ({
      ...prev,
      [qId]: !prev[qId]
    }));
  };

  // Expand / collapse all logic
  const allCurrentQIds = isRawMode
    ? currentTopic.questions.map((q) => q.id)
    : isSortedTopicMode
      ? currentSortedItem.groups.flatMap((g) => g.questions.map((q) => q.id))
      : cardData.categories.flatMap((c) => c.questions.map((q) => q.no));

  const allExpanded = allCurrentQIds.length > 0 && allCurrentQIds.every((id) => openQuestions[id]);

  const toggleExpandAll = () => {
    if (allExpanded) {
      setOpenQuestions({});
    } else {
      const nextOpen = {};
      allCurrentQIds.forEach((id) => {
        nextOpen[id] = true;
      });
      setOpenQuestions(nextOpen);
    }
  };

  return (
    <div className="forensic-container">
      {/* Top Controller Bar */}
      <div className="exam-controller">
        {/* Row 1: Mode switcher, nav buttons, indicator, expand all */}
        <div className="controller-row main-controls">
          <div className="set-switcher-bar">
            {setKeys.map((sKey) => {
              const isActive = currentSet === sKey;
              return (
                <button
                  key={sKey}
                  className={`set-btn ${isActive ? "active" : ""}`}
                  onClick={() => handleSetChange(sKey)}
                >
                  Set {sKey}
                </button>
              );
            })}
            <button
              className={`set-btn raw-btn ${isRawMode ? "active" : ""}`}
              onClick={() => handleSetChange("raw")}
              title="Raw Viva Questions (54 Batch & Teacher Viva Solutions)"
            >
              Raw Questions
            </button>
          </div>

          <div className="card-indicator">
            {isRawMode ? (
              <span>Topic {currentTopicIdx + 1} / {rawTopicsData.length}</span>
            ) : isSortedTopicMode ? (
              <span>Item {currentSortedItemIdx + 1} / {sortedItems.length}</span>
            ) : (
              <span>Set {currentCardKey} / 25</span>
            )}
          </div>

          <button
            className="ctrl-btn expand-all-btn"
            onClick={toggleExpandAll}
            title="Expand or collapse all answers"
          >
            {allExpanded ? "Collapse All" : "Expand All"}
          </button>
        </div>

        {/* Row 2: Card / Topic Selector Pills */}
        <div className="card-selector-bar">
          {!isRawMode && (
            <div className="view-mode-toggle" role="group" aria-label="Set view mode">
              <button
                className={`set-btn ${!isSortedTopicMode ? "active" : ""}`}
                onClick={() => handleViewModeChange("cards")}
                title="View by SOE Sets 01–25"
              >
                By Sets
              </button>
              <button
                className={`set-btn ${isSortedTopicMode ? "active" : ""}`}
                onClick={() => handleViewModeChange("topics")}
                title="View sorted by Item Topics 01–10 (deduplicated)"
              >
                By Topic
              </button>
            </div>
          )}

          {isRawMode ? (
            <div className="raw-topic-selector">
              <div className="selector-header">
                <span className="selector-label">Topic:</span>
                <select
                  className="topic-dropdown"
                  value={currentTopicIdx}
                  onChange={(e) => handleTopicChange(parseInt(e.target.value, 10))}
                >
                  {rawTopicsData.map((t, idx) => (
                    <option key={t.id} value={idx}>
                      {idx + 1}. {t.title} ({t.question_count} Qs)
                    </option>
                  ))}
                </select>
              </div>

              <div className="pill-grid">
                {rawTopicsData.map((t, idx) => {
                  const isActive = idx === currentTopicIdx;
                  return (
                    <button
                      key={t.id}
                      className={`card-pill topic-pill ${isActive ? "active" : ""}`}
                      onClick={() => handleTopicChange(idx)}
                      title={`${idx + 1}. ${t.title} (${t.question_count} Qs)`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : isSortedTopicMode ? (
            <div className="raw-topic-selector">
              <div className="selector-header">
                <span className="selector-label">Item Topic:</span>
                <select
                  className="topic-dropdown"
                  value={currentSortedItemIdx}
                  onChange={(e) => handleSortedItemChange(parseInt(e.target.value, 10))}
                >
                  {sortedItems.map((it, idx) => (
                    <option key={it.itemNo} value={idx}>
                      Item {it.itemNo}: {it.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pill-grid">
                {sortedItems.map((it, idx) => {
                  const isActive = idx === currentSortedItemIdx;
                  return (
                    <button
                      key={it.itemNo}
                      className={`card-pill topic-pill ${isActive ? "active" : ""}`}
                      onClick={() => handleSortedItemChange(idx)}
                      title={`Item ${it.itemNo}: ${it.title} (${it.distinctCount} distinct)`}
                    >
                      {it.itemNo}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="pill-grid">
              {cardKeys.map((key) => {
                const isActive = key === currentCardKey;
                return (
                  <button
                    key={key}
                    className={`card-pill ${isActive ? "active" : ""}`}
                    onClick={() => handleCardChange(key)}
                  >
                    {key}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Main Sheet Container */}
      <div className="card-sheet">
        {isRawMode ? (
          /* ==================== RAW QUESTIONS VIEW ==================== */
          <div>
            <div className="sheet-header">
              <div className="set-title">Forensic Medicine • Raw Viva Questions</div>
            </div>

            <div className="card-subhead raw-subhead">
              <div className="topic-main-title">
                {currentTopicIdx + 1}. {currentTopic.title}
              </div>
              <div className="topic-meta">
                <span className="meta-badge">{currentTopic.question_count} Questions</span>
              </div>
            </div>

            {/* DESKTOP VIEW: Raw Questions Table */}
            <div className="desktop-view">
              <table className="soe-table raw-table">
                <thead>
                  <tr>
                    <th className="th-no">Que.<br />no</th>
                    <th className="th-source">Contributor / Examiner</th>
                    <th className="th-question">Question</th>
                  </tr>
                </thead>
                <tbody>
                  {groupedRawQuestions.map((group) => (
                    <React.Fragment key={group.title}>
                      <tr className="raw-cat-row">
                        <td colSpan={3} className="raw-cat-cell">
                          <span className="raw-cat-title">{group.title}</span>
                        </td>
                      </tr>

                      {group.questions.map((q) => {
                        const isOpen = !!openQuestions[q.id];
                        return (
                          <React.Fragment key={q.id}>
                            <tr
                              className={`q-row ${isOpen ? "active-row" : ""}`}
                              onClick={() => toggleQuestion(q.id)}
                              title="Click to toggle answer"
                            >
                              <td className="td-no">{q.q_num}</td>
                              <td className="td-source">
                                <span className="contributor-name">
                                  {q.credit || "—"}
                                </span>
                              </td>
                              <td className="td-question">
                                <div className="question-content">
                                  <span className="question-text">{q.question}</span>
                                  <span className={`toggle-icon ${isOpen ? "expanded" : ""}`}>
                                    {isOpen ? "▲" : "▼"}
                                  </span>
                                </div>
                              </td>
                            </tr>

                            {isOpen && (
                              <tr className="dropdown-row">
                                <td className="td-no-blank" colSpan={2}></td>
                                <td className="td-answer">
                                  <div className="answer-box">
                                    <div className="answer-header">Answer:</div>
                                    <div className="markdown-body">
                                      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                                        {q.answer}
                                      </ReactMarkdown>
                                    </div>
                                    {q.page_ref && (
                                      <div className="page-ref-box">
                                        <span className="page-ref-label">Page Reference:</span> {q.page_ref}
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MOBILE VIEW */}
            <div className="mobile-view">
              <table className="mobile-exam-table">
                <thead>
                  <tr>
                    <th className="m-th-no">Que.</th>
                    <th className="m-th-question">Question</th>
                  </tr>
                </thead>
                <tbody>
                  {groupedRawQuestions.map((group) => (
                    <React.Fragment key={group.title}>
                      <tr className="mobile-cat-row">
                        <td colSpan={2} className="mobile-cat-cell">
                          <span className="mobile-cat-title">{group.title}</span>
                        </td>
                      </tr>

                      {group.questions.map((q) => {
                        const isOpen = !!openQuestions[q.id];
                        return (
                          <React.Fragment key={q.id}>
                            <tr
                              className={`mobile-q-row ${isOpen ? "active-q" : ""}`}
                              onClick={() => toggleQuestion(q.id)}
                            >
                              <td className="mobile-q-no">{q.q_num}</td>
                              <td className="mobile-q-cell">
                                <div className="mobile-q-wrap">
                                  <div className="mobile-q-main">
                                    <span className="mobile-q-text">{q.question}</span>
                                    {q.credit && (
                                      <div className="m-contributor">
                                        — {q.credit}
                                      </div>
                                    )}
                                  </div>
                                  <span className="mobile-toggle-indicator">
                                    {isOpen ? "▲" : "▼"}
                                  </span>
                                </div>
                              </td>
                            </tr>

                            {isOpen && (
                              <tr className="mobile-ans-row">
                                <td colSpan={2} className="mobile-ans-cell">
                                  <div className="answer-box">
                                    <div className="answer-header">Answer:</div>
                                    <div className="markdown-body">
                                      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                                        {q.answer}
                                      </ReactMarkdown>
                                    </div>
                                    {q.page_ref && (
                                      <div className="page-ref-box">
                                        <span className="page-ref-label">Page Reference:</span> {q.page_ref}
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : isSortedTopicMode ? (
          /* ==================== SET 01 & 02 SORTED BY TOPIC VIEW ==================== */
          <div>
            <div className="sheet-header">
              <div className="set-title">Forensic Medicine • Set – {currentSet} (By Topic)</div>
            </div>

            <div className="card-subhead raw-subhead">
              <div className="topic-main-title">
                Item {currentSortedItem.itemNo}: {currentSortedItem.title}
              </div>
            </div>

            {/* DESKTOP VIEW: Sorted Topic Table */}
            <div className="desktop-view">
              <table className="soe-table raw-table sorted-topic-table">
                <thead>
                  <tr>
                    <th className="th-no">Que.<br />no</th>
                    <th className="th-question">Question</th>
                  </tr>
                </thead>
                <tbody>
                  {currentSortedItem.groups.map((group) => (
                    <React.Fragment key={group.title}>
                      <tr className="raw-cat-row">
                        <td colSpan={2} className="raw-cat-cell">
                          <span className="raw-cat-title">{group.title}</span>
                        </td>
                      </tr>

                      {group.questions.map((q) => {
                        const isOpen = !!openQuestions[q.id];
                        const setRefsText = formatSetRefs(q.cards);
                        return (
                          <React.Fragment key={q.id}>
                            <tr
                              className={`q-row ${isOpen ? "active-row" : ""}`}
                              onClick={() => toggleQuestion(q.id)}
                              title="Click to toggle answer"
                            >
                              <td className="td-no">{String(q.num).padStart(2, "0")}</td>
                              <td className="td-question">
                                <div className="question-content">
                                  <span className="question-text">
                                    {q.question}
                                    {setRefsText && (
                                      <span className="inline-set-refs">
                                        {" "}({setRefsText})
                                      </span>
                                    )}
                                  </span>
                                  <span className={`toggle-icon ${isOpen ? "expanded" : ""}`}>
                                    {isOpen ? "▲" : "▼"}
                                  </span>
                                </div>
                              </td>
                            </tr>

                            {isOpen && (
                              <tr className="dropdown-row">
                                <td className="td-no-blank"></td>
                                <td className="td-answer">
                                  <div className="answer-box">
                                    <div className="answer-header">Answer:</div>
                                    <div className="markdown-body">
                                      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                                        {q.answerMarkdown}
                                      </ReactMarkdown>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MOBILE VIEW: Sorted Topic Table */}
            <div className="mobile-view">
              <table className="mobile-exam-table">
                <thead>
                  <tr>
                    <th className="m-th-no">Que.</th>
                    <th className="m-th-question">Question</th>
                  </tr>
                </thead>
                <tbody>
                  {currentSortedItem.groups.map((group) => (
                    <React.Fragment key={group.title}>
                      <tr className="mobile-cat-row">
                        <td colSpan={2} className="mobile-cat-cell">
                          <span className="mobile-cat-title">{group.title}</span>
                        </td>
                      </tr>

                      {group.questions.map((q) => {
                        const isOpen = !!openQuestions[q.id];
                        const setRefsText = formatSetRefs(q.cards);
                        return (
                          <React.Fragment key={q.id}>
                            <tr
                              className={`mobile-q-row ${isOpen ? "active-q" : ""}`}
                              onClick={() => toggleQuestion(q.id)}
                            >
                              <td className="mobile-q-no">{String(q.num).padStart(2, "0")}</td>
                              <td className="mobile-q-cell">
                                <div className="mobile-q-wrap">
                                  <div className="mobile-q-main">
                                    <span className="mobile-q-text">
                                      {q.question}
                                      {setRefsText && (
                                        <span className="inline-set-refs">
                                          {" "}({setRefsText})
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                  <span className="mobile-toggle-indicator">
                                    {isOpen ? "▲" : "▼"}
                                  </span>
                                </div>
                              </td>
                            </tr>

                            {isOpen && (
                              <tr className="mobile-ans-row">
                                <td colSpan={2} className="mobile-ans-cell">
                                  <div className="answer-box">
                                    <div className="answer-header">Answer:</div>
                                    <div className="markdown-body">
                                      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                                        {q.answerMarkdown}
                                      </ReactMarkdown>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* ==================== SET 01 & 02 EXAM CARD VIEW ==================== */
          <div>
            <div className="sheet-header">
              <div className="set-title">Forensic Medicine • Set – {cardData.setNumber}</div>
            </div>

            <div className="card-subhead">
              <span>SOE Card no: {cardData.cardNumber}</span>
            </div>

            {/* DESKTOP VIEW */}
            <div className="desktop-view">
              <table className="soe-table">
                <thead>
                  <tr>
                    <th className="th-type">Type of Question</th>
                    <th className="th-no">Que.<br />no</th>
                    <th className="th-question">Question</th>
                  </tr>
                </thead>
                <tbody>
                  {cardData.categories.map((category) => {
                    const catRowSpan = category.questions.reduce(
                      (acc, q) => acc + (openQuestions[q.no] ? 2 : 1),
                      0
                    );

                    return (
                      <React.Fragment key={category.name}>
                        {category.questions.map((q, idx) => {
                          const isOpen = !!openQuestions[q.no];
                          return (
                            <React.Fragment key={q.no}>
                              <tr
                                className={`q-row ${isOpen ? "active-row" : ""}`}
                                onClick={() => toggleQuestion(q.no)}
                                title="Click to toggle answer"
                              >
                                {idx === 0 && (
                                  <td className="td-type" rowSpan={catRowSpan}>
                                    <span className="type-label">{category.name}</span>
                                  </td>
                                )}
                                <td className="td-no">{q.no}</td>
                                <td className="td-question">
                                  <div className="question-content">
                                    <span className="question-text">{q.text}</span>
                                    <span className={`toggle-icon ${isOpen ? "expanded" : ""}`}>
                                      {isOpen ? "▲" : "▼"}
                                    </span>
                                  </div>
                                </td>
                              </tr>

                              {isOpen && (
                                <tr className="dropdown-row">
                                  <td className="td-no-blank"></td>
                                  <td className="td-answer">
                                    <div className="answer-box">
                                      <div className="answer-header">Answer:</div>
                                      <div className="markdown-body">
                                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                                          {q.answerMarkdown}
                                        </ReactMarkdown>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* MOBILE VIEW */}
            <div className="mobile-view">
              <table className="mobile-exam-table">
                <thead>
                  <tr>
                    <th className="m-th-no">Que.</th>
                    <th className="m-th-question">Question</th>
                  </tr>
                </thead>
                <tbody>
                  {cardData.categories.map((category) => (
                    <React.Fragment key={category.name}>
                      <tr className="mobile-cat-row">
                        <td colSpan={2} className="mobile-cat-cell">
                          <span className="mobile-cat-title">{category.name}</span>
                        </td>
                      </tr>

                      {category.questions.map((q) => {
                        const isOpen = !!openQuestions[q.no];
                        return (
                          <React.Fragment key={q.no}>
                            <tr
                              className={`mobile-q-row ${isOpen ? "active-q" : ""}`}
                              onClick={() => toggleQuestion(q.no)}
                            >
                              <td className="mobile-q-no">{q.no}</td>
                              <td className="mobile-q-cell">
                                <div className="mobile-q-wrap">
                                  <span className="mobile-q-text">{q.text}</span>
                                  <span className="mobile-toggle-indicator">
                                    {isOpen ? "▲" : "▼"}
                                  </span>
                                </div>
                              </td>
                            </tr>

                            {isOpen && (
                              <tr className="mobile-ans-row">
                                <td colSpan={2} className="mobile-ans-cell">
                                  <div className="answer-box">
                                    <div className="answer-header">Answer:</div>
                                    <div className="markdown-body">
                                      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                                        {q.answerMarkdown}
                                      </ReactMarkdown>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Discreet Question Mark Trigger */}
      <div className="credits-bottom-bar">
        <button
          className="credits-btn"
          onClick={() => setShowCredits(true)}
          title="Credits"
          aria-label="Credits"
        >
          ?
        </button>
      </div>

      {/* Minimalist Credits Modal */}
      {showCredits && (
        <div className="credits-overlay" onClick={() => setShowCredits(false)}>
          <div className="credits-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="credits-modal-header-simple">
              <button
                className="credits-modal-close"
                onClick={() => setShowCredits(false)}
                title="Close"
              >
                &times;
              </button>
            </div>
            <div className="credits-modal-content">
              <p className="credit-line">
                by{" "}
                <a
                  href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="credit-author-link"
                >
                  Mohammad Naim
                </a>
              </p>
              <p className="credit-line-sub">
                using <strong>Google's NotebookLM</strong> &amp; <strong>Concept Guide</strong>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ForensicView;
