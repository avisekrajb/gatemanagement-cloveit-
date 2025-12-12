import React, { useState, useEffect } from 'react';
import { Card, Table, Badge, Button, Modal, Form, Alert, Spinner } from 'react-bootstrap';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';

const DepartmentsList = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: ''
  });

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('http://localhost:5000/api/departments');
      setDepartments(data.departments || []);
    } catch (error) {
      console.error('Failed to fetch departments:', error);
      toast.error('Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingDepartment) {
        await axios.put(`http://localhost:5000/api/departments/${editingDepartment._id}`, formData);
        toast.success('Department updated successfully');
      } else {
        await axios.post('http://localhost:5000/api/departments', formData);
        toast.success('Department created successfully');
      }
      setShowModal(false);
      setEditingDepartment(null);
      setFormData({ name: '', code: '', description: '' });
      fetchDepartments();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Operation failed');
    }
  };

  const handleEdit = (dept) => {
    setEditingDepartment(dept);
    setFormData({
      name: dept.name,
      code: dept.code,
      description: dept.description || ''
    });
    setShowModal(true);
  };

  const toggleDepartmentStatus = async (deptId, currentStatus) => {
    try {
      await axios.put(`http://localhost:5000/api/departments/${deptId}`, {
        isActive: !currentStatus
      });
      toast.success('Department status updated');
      fetchDepartments();
    } catch (error) {
      toast.error('Failed to update department status');
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
        <p className="mt-3">Loading departments...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Departments Management</h2>
        <Button variant="primary" onClick={() => setShowModal(true)}>
          <FaPlus /> Add Department
        </Button>
      </div>

      {departments.length === 0 ? (
        <Alert variant="info">
          No departments found. Create your first department.
        </Alert>
      ) : (
        <Card>
          <Card.Body>
            <Table responsive hover>
              <thead>
                <tr>
                  <th>Department Name</th>
                  <th>Code</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map(dept => (
                  <tr key={dept._id}>
                    <td>{dept.name}</td>
                    <td><Badge bg="info">{dept.code}</Badge></td>
                    <td>{dept.description || 'No description'}</td>
                    <td>
                      <Badge bg={dept.isActive ? 'success' : 'danger'}>
                        {dept.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td>
                      <Button
                        size="sm"
                        variant="outline-primary"
                        className="me-2"
                        onClick={() => handleEdit(dept)}
                      >
                        <FaEdit />
                      </Button>
                      <Button
                        size="sm"
                        variant={dept.isActive ? 'outline-danger' : 'outline-success'}
                        onClick={() => toggleDepartmentStatus(dept._id, dept.isActive)}
                      >
                        {dept.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card.Body>
        </Card>
      )}

      {/* Add/Edit Department Modal */}
      <Modal show={showModal} onHide={() => {
        setShowModal(false);
        setEditingDepartment(null);
        setFormData({ name: '', code: '', description: '' });
      }}>
        <Modal.Header closeButton>
          <Modal.Title>{editingDepartment ? 'Edit Department' : 'Add New Department'}</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Department Name *</Form.Label>
              <Form.Control
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                required
                placeholder="e.g., Tax Department"
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Department Code *</Form.Label>
              <Form.Control
                value={formData.code}
                onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})}
                required
                placeholder="e.g., TAX"
                maxLength={10}
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Brief description of the department"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {editingDepartment ? 'Update Department' : 'Create Department'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default DepartmentsList;