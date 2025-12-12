import React, { useState, useEffect } from 'react';
import { Form, InputGroup, Button, Alert, Spinner, Badge } from 'react-bootstrap';
import { FaSearch, FaTimes, FaQrcode } from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';

const SmartSearch = ({ 
    onVisitorFound, 
    onSearchComplete, 
    placeholder = "Enter Visitor ID, Phone, or Name",
    quickSearch = true,
    showActiveOnly = false
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [searchType, setSearchType] = useState('auto'); // auto, exact, quick
    const [lastSearch, setLastSearch] = useState('');
    const [debounceTimer, setDebounceTimer] = useState(null);

    // Auto-detect search type based on input
    const detectSearchType = (term) => {
        const trimmed = term.trim();
        
        // Visitor ID pattern: VIS followed by numbers
        if (/^VIS\d{10,}$/.test(trimmed)) {
            return 'exact';
        }
        
        // Phone number (Nepali: 98XXXXXXXX)
        if (/^98\d{8}$/.test(trimmed)) {
            return 'exact';
        }
        
        // Citizenship number (Nepali format)
        if (/^\d{1,4}-\d{1,5}-\d{1,5}$/.test(trimmed)) {
            return 'exact';
        }
        
        // Single word - likely Visitor ID or partial name
        if (!trimmed.includes(' ') && trimmed.length >= 6) {
            return 'exact';
        }
        
        // Multiple words - likely name
        if (trimmed.includes(' ') && trimmed.length >= 3) {
            return 'quick';
        }
        
        return 'auto';
    };

    const handleSearch = async (type = 'auto') => {
        if (!searchTerm.trim() || searchTerm.trim().length < 3) {
            toast.warning('Please enter at least 3 characters');
            return;
        }

        const query = searchTerm.trim();
        if (query === lastSearch && searchResults.length > 0) {
            return; // Don't search same query again
        }

        setLoading(true);
        setLastSearch(query);
        setSearchResults([]);

        try {
            let endpoint = '';
            let params = {};

            if (type === 'quick' && quickSearch) {
                endpoint = '/api/visitors/search/quick';
                params = { query };
            } else if (type === 'exact') {
                // Determine field based on input
                if (/^VIS\d+$/.test(query)) {
                    endpoint = `/api/visitors/search/field/visitorId/${query}`;
                } else if (/^98\d{8}$/.test(query)) {
                    endpoint = `/api/visitors/search/field/phone/${query}`;
                } else if (/^\d+-\d+-\d+$/.test(query)) {
                    endpoint = `/api/visitors/search/field/citizenshipNo/${query}`;
                } else {
                    endpoint = '/api/visitors/search/visitors';
                    params = { query, exactMatch: true };
                }
            } else {
                endpoint = '/api/visitors/search/visitors';
                params = { query };
            }

            if (showActiveOnly && !params.query) {
                params.status = 'in_progress';
            }

            const { data } = await axios.get(`http://localhost:5000${endpoint}`, { params });

            if (data.success) {
                if (data.found === false) {
                    // Try broader search if exact search fails
                    if (type === 'exact') {
                        await handleSearch('auto');
                        return;
                    }
                    
                    setSearchResults([]);
                    toast.info(data.message || 'No matching visitors found');
                } else if (data.visitor) {
                    // Single visitor found
                    setSearchResults([data.visitor]);
                    if (onVisitorFound) {
                        onVisitorFound(data.visitor);
                    }
                } else if (data.visitors) {
                    // Multiple visitors found
                    setSearchResults(data.visitors);
                    if (data.visitors.length === 1 && onVisitorFound) {
                        onVisitorFound(data.visitors[0]);
                    }
                }
                
                if (onSearchComplete) {
                    onSearchComplete(data);
                }
            }
        } catch (error) {
            console.error('Search error:', error);
            toast.error(error.response?.data?.error || 'Search failed');
        } finally {
            setLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const detectedType = detectSearchType(searchTerm);
            setSearchType(detectedType);
            handleSearch(detectedType);
        }
    };

    // Debounced search for auto-suggest
    useEffect(() => {
        if (debounceTimer) {
            clearTimeout(debounceTimer);
        }

        if (searchTerm.trim().length >= 4) {
            const timer = setTimeout(() => {
                const detectedType = detectSearchType(searchTerm);
                if (detectedType === 'exact' && searchTerm.length >= 6) {
                    handleSearch('exact');
                }
            }, 500);
            
            setDebounceTimer(timer);
        }

        return () => {
            if (debounceTimer) {
                clearTimeout(debounceTimer);
            }
        };
    }, [searchTerm]);

    const clearSearch = () => {
        setSearchTerm('');
        setSearchResults([]);
        setLastSearch('');
    };

    const getInputPlaceholder = () => {
        if (searchTerm.length === 0) {
            return placeholder;
        }
        
        const detected = detectSearchType(searchTerm);
        if (detected === 'exact') {
            if (/^VIS/.test(searchTerm)) return "Visitor ID detected...";
            if (/^98/.test(searchTerm)) return "Phone number detected...";
            return "Searching exact match...";
        }
        
        return "Searching...";
    };

    return (
        <div className="smart-search">
            <InputGroup className="mb-3">
                <Form.Control
                    type="text"
                    placeholder={getInputPlaceholder()}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={handleKeyPress}
                    disabled={loading}
                    className="search-input"
                />
                
                {searchTerm && (
                    <Button
                        variant="outline-secondary"
                        onClick={clearSearch}
                        disabled={loading}
                    >
                        <FaTimes />
                    </Button>
                )}
                
                <Button
                    variant={searchType === 'exact' ? 'primary' : 'outline-primary'}
                    onClick={() => handleSearch(searchType)}
                    disabled={loading || searchTerm.length < 3}
                >
                    {loading ? (
                        <Spinner animation="border" size="sm" />
                    ) : (
                        <FaSearch />
                    )}
                </Button>
            </InputGroup>

            {/* Search hints */}
            {searchTerm.length > 0 && searchTerm.length < 6 && (
                <Alert variant="info" size="sm" className="mb-2">
                    <small>
                        <strong>Search tips:</strong><br/>
                        • Enter 6+ characters for exact search<br/>
                        • Use full Visitor ID (VIS...) for instant match<br/>
                        • Use phone number (98XXXXXXXX) for exact match
                    </small>
                </Alert>
            )}

            {/* Search Results */}
            {searchResults.length > 0 && (
                <div className="search-results mt-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <h6 className="mb-0">
                            Found {searchResults.length} visitor{searchResults.length !== 1 ? 's' : ''}
                        </h6>
                        <Badge bg="info">
                            {searchType === 'exact' ? 'Exact Match' : 'Smart Search'}
                        </Badge>
                    </div>
                    
                    <div className="list-group">
                        {searchResults.map((visitor, index) => (
                            <div 
                                key={visitor._id || index}
                                className="list-group-item list-group-item-action"
                                onClick={() => onVisitorFound && onVisitorFound(visitor)}
                                style={{ cursor: 'pointer' }}
                            >
                                <div className="d-flex w-100 justify-content-between">
                                    <div>
                                        <h6 className="mb-1">{visitor.name}</h6>
                                        <small className="text-muted">
                                            ID: {visitor.visitorId} | 
                                            Phone: {visitor.phone} | 
                                            Status: <Badge bg={
                                                visitor.status === 'completed' ? 'success' :
                                                visitor.status === 'in_progress' ? 'warning' :
                                                'secondary'
                                            }>
                                                {visitor.status}
                                            </Badge>
                                        </small>
                                    </div>
                                    <div className="text-end">
                                        <small>
                                            {visitor.department?.name}<br/>
                                            {new Date(visitor.entryTime).toLocaleDateString()}
                                        </small>
                                    </div>
                                </div>
                                {visitor.matchScore > 80 && (
                                    <Badge bg="success" className="mt-2">
                                        High match ({Math.round(visitor.matchScore)}%)
                                    </Badge>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* No results message */}
            {lastSearch && searchResults.length === 0 && !loading && (
                <Alert variant="warning" className="mt-3">
                    <strong>No matches found for:</strong> "{lastSearch}"<br/>
                    <small className="mt-2 d-block">
                        Try:
                        <ul className="mb-0">
                            <li>Full Visitor ID starting with "VIS"</li>
                            <li>Complete 10-digit phone number</li>
                            <li>Full name with correct spelling</li>
                        </ul>
                    </small>
                </Alert>
            )}
        </div>
    );
};

export default SmartSearch;